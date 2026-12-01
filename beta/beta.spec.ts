/**
 * Beta simulation: 20 scripted personas use the app over simulated days.
 * Each persona logs issues (crashes, console errors, broken invariants,
 * overflow, slow actions, failed steps) to beta/out/<id>.json.
 * Run: npx playwright test -c beta/playwright.config.ts
 */
import { test, type Page } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import personas from './personas.json' with { type: 'json' }
import { overflow, playCurrentGame, playRunner, readStore, runWorkout, setDayOffset, setup } from '../e2e/helpers'

interface Persona { id: string; width: number; skill: number; days: number[]; behavior: string[]; reducedMotion?: boolean }
interface Issue { day: number; step: string; kind: string; detail: string }

const MAX: Record<string, number> = { 'number-span': 18, nback: 12, 'grid-recall': 11, 'pair-flip': 9, 'name-tag': 6, decks: 1 }

mkdirSync('beta/out', { recursive: true })

for (const p of personas as Persona[]) {
  test(p.id, async ({ page, context }) => {
    test.setTimeout(20 * 60_000)
    const issues: Issue[] = []
    let day = p.days[0]
    let step = 'start'
    const log = (kind: string, detail: string) => issues.push({ day, step, kind, detail: detail.slice(0, 400) })
    page.on('pageerror', (e) => log('pageerror', e.message))
    page.on('console', (m) => {
      if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)|ERR_INTERNET_DISCONNECTED/.test(m.text())) log('console-error', m.text())
      if (m.type() === 'warning' && /React|Maximum update|act\(|key/.test(m.text())) log('react-warning', m.text())
    })
    await page.setViewportSize({ width: p.width, height: p.width >= 768 ? 1024 : 760 })
    await setup(page, { scale: 0.05, reducedMotion: p.reducedMotion })
    await page.goto('/')

    const ctx = { page, context, p, log, get day() { return day } }
    let sessionsBefore = 0
    try {
      for (const d of p.days) {
        day = d
        await setDayOffset(page, d)
        await page.reload()
        for (const b of p.behavior) {
          // One-time behaviours run on the first day only.
          if (ONCE.has(b) && d !== p.days[0]) continue
          step = b
          const t0 = Date.now()
          try {
            await BEHAVIORS[b](ctx)
          } catch (e) {
            log('step-failed', (e as Error).message.split('\n')[0])
            await page.screenshot({ path: `beta/out/${p.id}-d${d}-${b}.png` }).catch(() => null)
            await page.goto('/').catch(() => null)
          }
          const dt = Date.now() - t0
          if (b === 'explore-tabs' && dt > 8000) log('slow', `explore-tabs took ${dt} ms`)
        }
        step = 'invariants'
        await checkInvariants(page, log)
        const s = await readStore(page)
        if (s?.sessions && p.behavior.includes('workout') && s.sessions.length <= sessionsBefore) log('no-session', `day ${d}: workout did not add a session`)
        sessionsBefore = s?.sessions?.length ?? 0
      }
    } finally {
      const s = await readStore(page).catch(() => null)
      writeFileSync(`beta/out/${p.id}.json`, JSON.stringify({
        persona: p, issues,
        final: s && {
          sessions: s.sessions?.length, streak: s.streak, levels: Object.fromEntries(Object.entries(s.games ?? {}).map(([k, v]) => [k, (v as { level: number }).level])),
          areas: s.areas, cards: s.cards?.length,
        },
      }, null, 2))
    }
  })
}

type Ctx = { page: Page; context: import('@playwright/test').BrowserContext; p: Persona; log: (k: string, d: string) => void; day: number }

const ONCE = new Set(['skip-onboarding', 'skip-onboarding-early', 'baseline', 'import-200-cards', 'length-5', 'length-2', 'make-deck-ui',
  'inject-max-levels', 'long-name-onboarding', 'long-deck-text', 'fiddle-settings', 'keyboard-nav', 'keyboard-number-span', 'delete-deck-with-due', 'quit-before-play', 'quit-after-one', 'bad-imports'])

async function toTab(page: Page, t: string) {
  await page.getByTestId(`tab-${t}`).click()
  await page.getByTestId(`screen-${t}`).waitFor({ timeout: 5000 })
}

async function checkOverflow(page: Page, log: Ctx['log'], where: string) {
  const o = await overflow(page)
  if (o.length) log('overflow', `${where}: ${o.slice(0, 3).join('; ')}`)
}

async function checkInvariants(page: Page, log: Ctx['log']) {
  const s = await readStore(page)
  if (!s) return
  const bad = (m: string) => log('invariant', m)
  for (const [g, v] of Object.entries(s.games ?? {}) as [string, { level: number; peak: number }][]) {
    if (!(v.level >= 1 && v.level <= MAX[g])) bad(`${g} level ${v.level} outside 1..${MAX[g]}`)
    if (!(v.peak >= v.level)) bad(`${g} peak ${v.peak} < level ${v.level}`)
  }
  for (const [a, v] of Object.entries(s.areas ?? {}) as [string, { score?: number }][]) {
    if (v.score !== undefined && !(Number.isFinite(v.score) && v.score >= 0 && v.score <= 1000)) bad(`area ${a} score ${v.score}`)
  }
  for (const x of s.sessions ?? []) {
    if (!Number.isFinite(x.overall)) bad(`session overall ${x.overall}`)
    for (const r of x.results) if (!Number.isFinite(r.perf) || !Number.isFinite(r.accuracy) || r.accuracy < 0 || r.accuracy > 1) bad(`result ${r.gameId} perf ${r.perf} acc ${r.accuracy}`)
  }
  for (const c of s.cards ?? []) {
    if (!(c.ease >= 1.3) || !(c.interval >= 0) || !/^\d{4}-\d\d-\d\d$/.test(c.due)) bad(`card ${c.id} ease ${c.ease} int ${c.interval} due ${c.due}`)
  }
  if (s.streak && (s.streak.count < 0 || s.streak.best < s.streak.count)) bad(`streak ${JSON.stringify(s.streak)}`)
  const ids = new Set((s.sessions ?? []).map((x: { id: string }) => x.id))
  if (ids.size !== (s.sessions ?? []).length) bad('duplicate session ids')
}

const BEHAVIORS: Record<string, (c: Ctx) => Promise<void>> = {
  'skip-onboarding': async ({ page }) => {
    if (await page.getByTestId('onboarding').count()) {
      await page.getByTestId('onb-next').click()
      await page.getByTestId('onb-next').click()
      await page.getByTestId('onb-skip-baseline').click()
    }
    await page.getByTestId('screen-today').waitFor()
  },
  'skip-onboarding-early': async ({ page }) => {
    await page.getByTestId('onb-skip').click()
    await page.getByTestId('screen-today').waitFor()
  },
  baseline: async ({ page, p }) => {
    await page.getByTestId('onb-name').fill(p.id.split('-')[1])
    await page.getByTestId('onb-next').click()
    await page.getByTestId('goal-spatial').click()
    await page.getByTestId('onb-next').click()
    await page.getByTestId('onb-baseline').click()
    await playRunner(page, p.skill)
    await page.getByTestId('screen-today').waitFor()
  },
  'long-name-onboarding': async ({ page, log }) => {
    await page.getByTestId('onb-name').fill('Bartholomew-Alexandrina Montgomery-Featherstonehaugh III of Somewhere')
    await page.getByTestId('onb-next').click()
    await checkOverflow(page, log, 'onboarding goals')
    await page.getByTestId('onb-next').click()
    await page.getByTestId('onb-skip-baseline').click()
    await checkOverflow(page, log, 'today with long name')
  },
  'explore-tabs': async ({ page, log }) => {
    for (const t of ['games', 'decks', 'progress', 'settings', 'today']) {
      const t0 = Date.now()
      await toTab(page, t)
      const dt = Date.now() - t0
      if (dt > 1500) log('slow', `tab ${t} took ${dt} ms`)
      await checkOverflow(page, log, `tab ${t}`)
    }
  },
  workout: async ({ page, p, log }) => {
    await toTab(page, 'today')
    const chips = await page.getByTestId('plan-chips').locator('span').allTextContents()
    const want = (await readStore(page))?.settings?.sessionLength ?? 3
    if (chips.length !== want) log('plan-size', `plan has ${chips.length} games, setting is ${want}: ${chips.join(', ')}`)
    await runWorkout(page, p.skill)
    await checkOverflow(page, log, 'today after workout')
  },
  'check-streak': async ({ page, log, p, day }) => {
    const idx = p.days.indexOf(day)
    const prev = p.days[idx - 1]
    const shown = Number((await page.getByTestId('streak').textContent())?.trim())
    // Expected streak counts back over consecutive training days.
    let exp = 1
    for (let i = idx; i > 0 && p.days[i] - p.days[i - 1] === 1; i--) exp++
    if (shown !== exp) log('streak', `day ${day} (prev ${prev}) shows ${shown}, expected ${exp}`)
  },
  'free-play-all': async ({ page, p }) => {
    for (const g of ['number-span', 'nback', 'grid-recall', 'pair-flip', 'name-tag']) {
      await toTab(page, 'games')
      await page.getByTestId(`play-${g}`).click()
      await playRunner(page, p.skill)
    }
  },
  'import-200-cards': async ({ page, log }) => {
    const s = await readStore(page)
    const today = await page.evaluate(() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` })
    const decks = [0, 1, 2].map((i) => ({ id: `deck${i}`, name: ['Spanish', 'Capitals', 'Colleagues'][i], created: 1 }))
    const cards = Array.from({ length: 200 }, (_, i) => ({ id: `c${i}`, deckId: `deck${i % 3}`, front: `Front ${i}`, back: `Back ${i}`, ease: 2.5, interval: 0, reps: 0, lapses: 0, due: today, created: i }))
    const backup = { app: 'memorize', version: 1, exportedAt: new Date().toISOString(), data: { ...s, decks, cards } }
    await toTab(page, 'settings')
    await page.getByTestId('import-file').setInputFiles({ name: 'cards.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)) })
    await page.getByTestId('import-confirm').click()
    await page.getByTestId('import-msg').waitFor()
    const n = (await readStore(page)).cards.length
    if (n !== 200) log('import', `expected 200 cards, got ${n}`)
    await toTab(page, 'decks')
    await checkOverflow(page, log, 'decks with 200 cards')
    const t0 = Date.now()
    await page.getByTestId('deck-row').first().click()
    await page.getByTestId('deck-detail').waitFor()
    if (Date.now() - t0 > 1500) log('slow', `opening deck with ~67 cards took ${Date.now() - t0} ms`)
  },
  'review-all': async ({ page, p, log }) => {
    await toTab(page, 'decks')
    const due = Number((await page.getByTestId('decks-due').textContent())?.replace(/\D/g, ''))
    if (due === 0) return
    await page.getByTestId('review-due').click()
    await page.getByTestId('game-start').click()
    await playCurrentGame(page, p.skill)
    await page.getByTestId('result-next').click()
    await page.getByTestId('summary-done').click()
    const after = Number((await page.getByTestId('decks-due').textContent())?.replace(/\D/g, ''))
    if (due > 20 && after < due - 20) log('review', `reviewed more than 20 (due ${due} → ${after})`)
  },
  'backup-roundtrip': async ({ page, log }) => {
    const before = await readStore(page)
    await toTab(page, 'settings')
    const dl = page.waitForEvent('download')
    await page.getByTestId('export').click()
    const file = await (await dl).path()
    await page.getByTestId('reset').click()
    await page.getByTestId('reset-confirm').click()
    await page.getByTestId('onb-skip').click()
    await toTab(page, 'settings')
    await page.getByTestId('import-file').setInputFiles(file!)
    await page.getByTestId('import-confirm').click()
    await page.getByTestId('import-msg').waitFor()
    const after = await readStore(page)
    if (JSON.stringify(after) !== JSON.stringify(before)) log('backup', 'restored data differs from exported data')
  },
  'bad-imports': async ({ page, log }) => {
    await toTab(page, 'settings')
    const before = JSON.stringify(await readStore(page))
    for (const [name, body] of [['empty.json', ''], ['arr.json', '[]'], ['other.json', '{"app":"otherapp","data":{}}'], ['partial.json', '{"app":"memorize","data":{"sessions":[],"decks":[],"cards":[]}}'],
      ['weird.json', '{"app":"memorize","data":{"sessions":"x","decks":[],"cards":[],"profile":{},"settings":{}}}'],
      ['nulls.json', '{"app":"memorize","data":{"sessions":[null],"decks":[],"cards":[{"id":1}],"profile":{},"settings":{}}}']] as const) {
      await page.getByTestId('import-file').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(body) })
      await page.waitForSelector('[data-testid="import-msg"], [data-testid="import-confirm"]')
      if (await page.getByTestId('import-confirm').count()) await page.getByTestId('import-confirm').click()
      await page.getByTestId('import-msg').waitFor()
      const msg = await page.getByTestId('import-msg').textContent()
      const now = JSON.stringify(await readStore(page))
      if (name === 'nulls.json') {
        if (now !== before) log('import-validation', `${name} accepted (msg "${msg}") and changed data; null session / malformed card got in`)
      } else if (now !== before) log('import-validation', `${name} changed data (msg "${msg}")`)
      // App must still work after each import.
      await toTab(page, 'today')
      await toTab(page, 'progress')
      await toTab(page, 'settings')
    }
  },
  'offline-workout': async ({ page, context, p }) => {
    await page.waitForFunction(async () => (await navigator.serviceWorker.ready).active?.state === 'activated', null, { timeout: 20_000 })
    await page.reload()
    await page.getByTestId('start-workout').click()
    await page.getByTestId('game-start').click()
    await context.setOffline(true)
    await playCurrentGame(page, p.skill)
    await playRunner(page, p.skill)
    await page.reload()
    await page.getByTestId('screen-today').waitFor()
    await toTab(page, 'progress')
    await context.setOffline(false)
  },
  'spam-workout': async ({ page, log }) => {
    await toTab(page, 'today')
    await page.getByTestId('start-workout').click()
    const end = Date.now() + 40_000
    // Monkey: click random buttons inside the runner, but never Quit.
    while (Date.now() < end) {
      if (await page.getByTestId('summary').count()) break
      const btns = page.locator('[data-testid="runner"] button:not([disabled]):not([data-testid="runner-quit"])')
      const n = await btns.count()
      if (n === 0) { await page.waitForTimeout(50); continue }
      await btns.nth(Math.floor(Math.random() * n)).click({ timeout: 500, force: true }).catch(() => null)
      if (await page.getByRole('dialog').count()) await page.keyboard.press('Escape')
    }
    if (!(await page.getByTestId('summary').count())) {
      // Finish properly so the day still counts.
      await playRunner(page, 0.5).catch((e) => log('spam-recover', (e as Error).message.split('\n')[0]))
    } else {
      await page.getByTestId('summary-done').click()
    }
  },
  'double-tap-buttons': async ({ page, log }) => {
    const before = (await readStore(page)).sessions.length
    await toTab(page, 'games')
    await page.getByTestId('play-pair-flip').dblclick()
    await page.waitForTimeout(400)
    await page.getByTestId('game-start').dblclick()
    await playCurrentGame(page, 1)
    await page.getByTestId('result-next').dblclick()
    if (!(await page.getByTestId('summary').count())) log('double-tap', 'double tap on Finish skipped the summary screen')
    await page.waitForTimeout(400)
    await page.getByTestId('summary-done').dblclick({ timeout: 5000 }).catch(() => null)
    await page.getByTestId('screen-games').waitFor({ timeout: 10_000 })
    const after = (await readStore(page)).sessions.length
    if (after - before !== 1) log('double-tap', `double taps saved ${after - before} sessions instead of 1`)
  },
  'keyboard-nav': async ({ page, log }) => {
    // Tab to the Games tab button and press Enter.
    let reached = false
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab')
      const id = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
      if (id === 'tab-settings') { reached = true; break }
    }
    if (!reached) { log('keyboard', 'could not reach Settings tab with Tab key'); return }
    await page.keyboard.press('Enter')
    await page.getByTestId('screen-settings').waitFor()
    await page.getByTestId('open-about').focus()
    await page.keyboard.press('Enter')
    await page.getByRole('dialog').waitFor()
    await page.keyboard.press('Escape')
    if (await page.getByRole('dialog').count()) log('keyboard', 'Escape did not close About sheet')
    const focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
    if (focused !== 'open-about') log('keyboard', `focus not restored after closing sheet (on ${focused})`)
  },
  'keyboard-number-span': async ({ page, log }) => {
    await toTab(page, 'games')
    await page.getByTestId('play-number-span').click()
    await page.getByTestId('game-start').click()
    for (let r = 0; r < 5; r++) {
      const digits: string[] = await page.evaluate(() => new Promise<string[]>((res) => {
        const seen: string[] = []; let last = ''
        const t = setInterval(() => {
          const d = document.querySelector('[data-testid="span-digit"]')?.textContent ?? ''
          if (d && d !== last) seen.push(d)
          last = d
          if (document.querySelector('[data-testid="span-answer"]') || !document.querySelector('[data-testid="game-number-span"]')) { clearInterval(t); res(seen) }
        }, 5)
      }))
      if (!(await page.getByTestId('span-answer').count())) break
      await page.keyboard.type(digits.join(''))
      await page.keyboard.press('Enter')
      await page.waitForFunction(() => !document.querySelector('[data-testid="span-answer"]'))
    }
    await page.getByTestId('game-result').waitFor({ timeout: 15_000 })
    const lvl = await page.getByTestId('result-level').textContent()
    if (!/→ 3/.test(lvl ?? '')) log('keyboard', `perfect keyboard play ended at "${lvl}" (expected Level 1 → 3)`)
    await page.getByTestId('result-next').click()
    await page.getByTestId('summary-done').click()
  },
  'quit-before-play': async ({ page, log }) => {
    const before = (await readStore(page)).sessions.length
    await page.getByTestId('start-workout').click()
    await page.getByTestId('runner-quit').click()
    await page.getByTestId('quit-confirm').click()
    await page.getByTestId('screen-today').waitFor()
    if ((await readStore(page)).sessions.length !== before) log('quit', 'quitting before playing saved a session')
  },
  'quit-after-one': async ({ page, p, log }) => {
    const before = (await readStore(page)).sessions.length
    await page.getByTestId('start-workout').click()
    await page.getByTestId('game-start').click()
    await playCurrentGame(page, p.skill)
    await page.getByTestId('result-next').click()
    await page.getByTestId('runner-quit').click()
    await page.getByTestId('quit-confirm').click()
    await page.getByTestId('screen-today').waitFor()
    const s = await readStore(page)
    if (s.sessions.length !== before + 1) log('quit', `quit after 1 game: sessions ${before} → ${s.sessions.length}`)
    else if (s.sessions.at(-1).kind !== 'free') log('quit', `partial workout saved as ${s.sessions.at(-1).kind}`)
    // A partial workout should not count as "workout done today".
    if (await page.getByText('Workout done today').count()) log('quit', 'partial workout shows "Workout done today"')
  },
  'length-5': async ({ page }) => {
    await toTab(page, 'settings')
    await page.getByTestId('session-length').getByRole('radio', { name: /^5/ }).click()
  },
  'length-2': async ({ page }) => {
    await toTab(page, 'settings')
    await page.getByTestId('session-length').getByRole('radio', { name: /^2/ }).click()
  },
  'make-deck-ui': async ({ page }) => {
    await toTab(page, 'decks')
    await page.getByTestId('new-deck').click()
    await page.getByTestId('deck-name').fill('People at work')
    await page.getByTestId('deck-create').click()
    await page.getByTestId('add-card').click()
    for (let i = 0; i < 6; i++) {
      await page.getByTestId('card-front-input').fill(`Person ${i}`)
      await page.getByTestId('card-back-input').fill(`Name ${i}`)
      await page.getByTestId('card-save-another').click()
    }
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Decks' }).first().click()
  },
  'long-deck-text': async ({ page, log }) => {
    await toTab(page, 'decks')
    await page.getByTestId('new-deck').click()
    await page.getByTestId('deck-name').fill('A very long deck name that keeps going and going on')
    await page.getByTestId('deck-create').click()
    await page.getByTestId('add-card').click()
    await page.getByTestId('card-front-input').fill('Supercalifragilisticexpialidocious'.repeat(6))
    await page.getByTestId('card-back-input').fill('word '.repeat(55))
    await page.getByTestId('card-save').click()
    await checkOverflow(page, log, 'deck detail long text')
    await page.getByRole('button', { name: 'Decks' }).first().click()
    await checkOverflow(page, log, 'deck list long name')
    await page.getByTestId('review-due').click()
    await page.getByTestId('game-start').click()
    await checkOverflow(page, log, 'review long card')
    await page.getByTestId('show-answer').click()
    await checkOverflow(page, log, 'review long card back')
    await page.getByTestId('rate-good').click()
    await page.getByTestId('result-next').click()
    await page.getByTestId('summary-done').click()
  },
  'delete-deck-with-due': async ({ page, log }) => {
    await toTab(page, 'decks')
    await page.getByTestId('deck-row').first().click()
    await page.getByRole('button', { name: 'Delete Deck' }).click()
    await page.getByTestId('deck-delete-confirm').click()
    await page.getByTestId('screen-decks').waitFor()
    await toTab(page, 'today')
    const due = await page.getByTestId('due-count').textContent()
    if (!/^0 /.test(due ?? '')) log('delete-deck', `due count after delete: ${due}`)
    const chips = await page.getByTestId('plan-chips').textContent()
    if (chips?.includes('My Decks')) log('delete-deck', 'workout still includes My Decks after deleting the only deck')
  },
  'fiddle-settings': async ({ page, log }) => {
    await toTab(page, 'settings')
    await page.getByTestId('settings-name').fill('')
    await page.getByTestId('settings-name').fill('Sam')
    for (const n of [/^2/, /^5/, /^3/]) await page.getByTestId('session-length').getByRole('radio', { name: n }).click()
    for (const n of ['On', 'Off', 'System']) await page.getByTestId('reduced-motion').getByRole('radio', { name: n }).click()
    await page.getByTestId('reset').click()
    await page.keyboard.press('Escape')
    if (await page.getByRole('dialog').count()) log('settings', 'Escape did not close reset sheet')
    await toTab(page, 'today')
    if (!(await page.getByText('Sam').count())) log('settings', 'name change not shown on Today')
  },
  'inject-max-levels': async ({ page }) => {
    await page.evaluate((MAX) => {
      const raw = JSON.parse(localStorage.getItem('memorize:data')!)
      raw.state.games = Object.fromEntries(Object.entries(MAX).filter(([k]) => k !== 'decks').map(([k, v]) => [k, { level: v, peak: v, lastPlayed: 1, plays: 1, bestPerf: 0 }]))
      localStorage.setItem('memorize:data', JSON.stringify(raw))
    }, MAX)
    await page.reload()
  },
}
