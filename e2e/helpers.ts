import { expect, type Page } from '@playwright/test'

export interface SetupOpts {
  /** Game timer multiplier (0.05..1). Default 0.08 = fast. */
  scale?: number
  /** Shift the clock forward this many days. */
  dayOffset?: number
  /** Skip onboarding by seeding an onboarded profile. */
  onboarded?: boolean
  reducedMotion?: boolean
}

/** Runs before the app loads: speed up game timers and optionally shift the date. */
export async function setup(page: Page, o: SetupOpts = {}) {
  await page.addInitScript(({ scale, dayOffset, onboarded }) => {
    ;(window as unknown as { __memorizeTimeScale: number }).__memorizeTimeScale = scale
    const off = (window.localStorage.getItem('test:dayOffset') ? Number(window.localStorage.getItem('test:dayOffset')) : dayOffset) * 86_400_000
    if (off) {
      const RealDate = Date
      class FakeDate extends RealDate {
        constructor(...a: unknown[]) {
          if (a.length === 0) super(RealDate.now() + off)
          else super(...(a as [number]))
        }
        static now() { return RealDate.now() + off }
      }
      ;(window as unknown as { Date: DateConstructor }).Date = FakeDate as unknown as DateConstructor
    }
    if (onboarded && !window.localStorage.getItem('memorize:data')) {
      window.localStorage.setItem('memorize:data', JSON.stringify({
        state: { version: 1, profile: { name: 'Test', goals: [], onboarded: true } }, version: 1,
      }))
    }
  }, { scale: o.scale ?? 0.08, dayOffset: o.dayOffset ?? 0, onboarded: o.onboarded ?? false })
  if (o.reducedMotion) await page.emulateMedia({ reducedMotion: 'reduce' })
}

/** Change the simulated day for the next page load (persists in localStorage). */
export async function setDayOffset(page: Page, days: number) {
  await page.evaluate((d) => localStorage.setItem('test:dayOffset', String(d)), days)
}

export type Skill = number // 0..1 probability of answering a round correctly

const rand = (p: number) => Math.random() < p

/** Play whichever game is on screen until the runner leaves the play stage. */
export async function playCurrentGame(page: Page, skill: Skill = 1) {
  const which = await detectGame(page)
  switch (which) {
    case 'number-span': return playNumberSpan(page, skill)
    case 'grid-recall': return playGridRecall(page, skill)
    case 'nback': return playNBack(page, skill)
    case 'pair-flip': return playPairFlip(page, skill)
    case 'name-tag': return playNameTag(page, skill)
    case 'decks': return playDecks(page, skill)
    default: throw new Error('Unknown game on screen')
  }
}

async function detectGame(page: Page): Promise<string> {
  for (const g of ['number-span', 'grid-recall', 'nback', 'pair-flip', 'name-tag', 'decks']) {
    if (await page.getByTestId(`game-${g}`).count()) return g
  }
  return 'none'
}

const playing = (page: Page, g: string) => page.getByTestId(`game-${g}`).count().then((n) => n > 0)

async function playNumberSpan(page: Page, skill: Skill) {
  while (await playing(page, 'number-span')) {
    // Collect digits as they flash.
    const digits: string[] = await page.evaluate(() => new Promise<string[]>((resolve) => {
      const seen: string[] = []
      let last = ''
      const t = setInterval(() => {
        const d = document.querySelector('[data-testid="span-digit"]')?.textContent ?? ''
        if (d && d !== last) seen.push(d)
        last = d
        if (document.querySelector('[data-testid="span-answer"]') || !document.querySelector('[data-testid="game-number-span"]')) {
          clearInterval(t); resolve(seen)
        }
      }, 5)
    }))
    if (!(await playing(page, 'number-span'))) return
    const lvl = Number((await page.getByTestId('game-level').textContent())?.replace(/\D/g, ''))
    let ans = lvl > 10 ? [...digits].reverse() : digits
    if (!rand(skill)) ans = ans.map((d, i) => (i === 0 ? String((Number(d) + 1) % 10) : d))
    for (const d of ans) await page.getByTestId(`key-${d}`).click()
    await page.getByTestId('span-submit').click()
    await page.waitForFunction(() => !document.querySelector('[data-testid="span-answer"]') || !document.querySelector('[data-testid="game-number-span"]'))
  }
}

async function playGridRecall(page: Page, skill: Skill) {
  while (await playing(page, 'grid-recall')) {
    await page.waitForSelector('[data-target="1"]', { timeout: 15_000 }).catch(() => null)
    if (!(await playing(page, 'grid-recall'))) return
    const targets = await page.$$eval('[data-target="1"]', (els) => els.map((e) => e.getAttribute('data-testid')!))
    await page.waitForSelector('[data-testid="cell-0"]:not([disabled])')
    const good = rand(skill)
    const taps = good ? targets : targets.slice(0, -1)
    for (const t of taps) await page.getByTestId(t).click()
    if (!good) {
      const wrong = await page.$$eval('[data-testid^="cell-"]', (els, tg) => els.map((e) => e.getAttribute('data-testid')!).find((id) => !tg.includes(id))!, targets)
      await page.getByTestId(wrong).click()
    }
    await page.waitForFunction(() => !document.querySelector('[data-testid="cell-0"]:not([disabled])'))
    await page.waitForFunction(() => document.querySelector('[data-target="1"]') || !document.querySelector('[data-testid="game-grid-recall"]'), null, { timeout: 15_000 })
  }
}

async function playNBack(page: Page, skill: Skill) {
  while (await playing(page, 'nback')) {
    const start = page.getByTestId('nback-start')
    await start.waitFor({ timeout: 15_000 }).catch(() => null)
    if (!(await playing(page, 'nback'))) return
    const lvl = Number((await page.getByTestId('game-level').textContent())?.replace(/\D/g, ''))
    const n = 1 + Math.floor((lvl - 1) / 3)
    await start.click()
    // Watch the lit tile and press Match exactly on matches (with errors by skill).
    await page.evaluate(({ n, skill }) => new Promise<void>((resolve) => {
      const hist: number[] = []
      let lastLit = -1
      const t = setInterval(() => {
        if (!document.querySelector('[data-testid="nback-match"]')) { clearInterval(t); resolve(); return }
        const el = document.querySelector('[data-lit="1"]')
        const pos = el ? Number(el.getAttribute('data-testid')!.split('-').pop()) : -1
        if (pos >= 0 && lastLit < 0) {
          hist.push(pos)
          const i = hist.length - 1
          const match = i >= n && hist[i] === hist[i - n]
          const press = Math.random() < skill ? match : !match
          if (press) (document.querySelector('[data-testid="nback-match"]') as HTMLButtonElement).click()
        }
        lastLit = pos
      }, 5)
    }), { n, skill })
    await page.waitForFunction(() => document.querySelector('[data-testid="nback-start"]') || !document.querySelector('[data-testid="game-nback"]'), null, { timeout: 20_000 })
  }
}

async function playPairFlip(page: Page, skill: Skill) {
  while (await playing(page, 'pair-flip')) {
    await page.waitForSelector('[data-testid="pf-card-0"]')
    const syms = await page.$$eval('[data-testid^="pf-card-"]', (els) => els.map((e) => Number(e.getAttribute('data-sym'))))
    const pairs = new Map<number, number[]>()
    syms.forEach((s, i) => pairs.set(s, [...(pairs.get(s) ?? []), i]))
    for (const [, [a, b]] of pairs) {
      if (!rand(skill)) {
        // A deliberate miss: flip a then a non-matching card.
        const other = syms.findIndex((s, i) => s !== syms[a] && i !== a)
        await page.getByTestId(`pf-card-${a}`).click()
        await page.getByTestId(`pf-card-${other}`).click()
        await page.waitForTimeout(900)
      }
      await page.getByTestId(`pf-card-${a}`).click()
      await page.getByTestId(`pf-card-${b}`).click()
    }
    // Wait for the next deal (all cards face down) or the end of the game.
    await page.waitForFunction(() => {
      if (!document.querySelector('[data-testid="game-pair-flip"]')) return true
      const cards = [...document.querySelectorAll('[data-testid^="pf-card-"]')]
      return cards.length > 0 && cards.every((c) => c.getAttribute('aria-label')?.includes('face down'))
    }, null, { timeout: 15_000 })
  }
}

async function playNameTag(page: Page, skill: Skill) {
  while (await playing(page, 'name-tag')) {
    const ready = page.getByTestId('nt-ready')
    await ready.waitFor({ timeout: 15_000 }).catch(() => null)
    if (!(await playing(page, 'name-tag'))) return
    if (await ready.count()) await ready.click().catch(() => null)
    const d = page.getByTestId('nt-distract')
    await d.waitFor({ timeout: 10_000 }).catch(() => null)
    while (await d.count()) {
      await d.getByRole('button').first().click().catch(() => null)
      await page.waitForTimeout(30)
    }
    while (await page.getByTestId('nt-option').count()) {
      const opts = page.getByTestId('nt-option')
      const correct = rand(skill)
      const target = correct ? opts.and(page.locator('[data-correct="1"]')) : opts.and(page.locator(':not([data-correct])')).first()
      await target.click().catch(() => null)
      // Wait until the answer colours clear (next question) or the quiz ends.
      await page.waitForFunction(() => ![...document.querySelectorAll('[data-testid="nt-option"]')].some((o) => o.className.includes('bg-good')), null, { timeout: 5000 }).catch(() => null)
    }
    await page.waitForFunction(() => document.querySelector('[data-testid="nt-ready"]') || !document.querySelector('[data-testid="game-name-tag"]'), null, { timeout: 15_000 }).catch(() => null)
  }
}

async function playDecks(page: Page, skill: Skill) {
  // Study steps show a Got It button; quiz steps show Show Answer then the ratings.
  // A user with no deck first picks a starter deck in the workout (R36).
  if (await page.locator('[data-step="pick-deck"]').count()) await page.getByTestId('pick-deck').first().click()
  for (;;) {
    if (await page.getByTestId('got-it').count()) { await page.getByTestId('got-it').click(); continue }
    if (await page.getByTestId('think-first').count()) { await page.getByTestId('think-first').click(); continue }
    if (await page.getByTestId('choice').count()) {
      const right = rand(skill)
      await page.locator(`[data-testid="choice"][data-correct="${right}"]`).first().click()
      await page.getByTestId(right ? 'confidence-sure' : 'quiz-next').click()
      continue
    }
    if (await page.getByTestId('answer-input').count()) {
      const answer = (await page.getByTestId('typed-form').getAttribute('data-answer')) ?? ''
      await page.getByTestId('answer-input').fill(rand(skill) ? answer : 'zzz')
      await page.getByTestId('answer-check').click()
      await page.getByTestId('quiz-next').click()
      continue
    }
    if (!(await page.getByTestId('show-answer').count())) break
    await page.getByTestId('show-answer').click()
    await page.getByTestId(rand(skill) ? 'rate-good' : 'rate-again').click()
  }
  const cont = page.getByRole('button', { name: 'Continue' })
  if (await cont.count()) await cont.click()
}

/** From the Today tab, run a full workout and return to Today. */
export async function runWorkout(page: Page, skill: Skill = 1) {
  await page.getByTestId('start-workout').click()
  await playRunner(page, skill)
}

/** Play every game in an open runner, then press Done on the summary. */
export async function playRunner(page: Page, skill: Skill = 1) {
  // Each game takes up to 4 passes (intro, play, result, breather); 5-game workouts need about 20.
  for (let guard = 0; guard < 30; guard++) {
    await page.waitForSelector('[data-testid="game-intro"], [data-testid="summary"], [data-testid="breather"], [data-testid="game-result"]', { timeout: 30_000 })
    if (await page.getByTestId('summary').count()) break
    if (await page.getByTestId('breather').count()) { await page.getByTestId('breather-skip').click().catch(() => null); continue }
    if (await page.getByTestId('game-result').count()) { await page.getByTestId('result-next').click(); continue }
    await page.getByTestId('game-start').click()
    await playCurrentGame(page, skill)
    await page.waitForSelector('[data-testid="game-result"], [data-testid="summary"], [data-testid="breather"]', { timeout: 30_000 })
  }
  await expect(page.getByTestId('summary')).toBeVisible()
  await page.getByTestId('summary-done').click()
}

export async function readStore(page: Page) {
  return page.evaluate(() => JSON.parse(localStorage.getItem('memorize:data') || '{}').state)
}

/** Returns selectors of elements wider than the viewport (horizontal overflow). */
export async function overflow(page: Page) {
  return page.evaluate(() => {
    const w = document.documentElement.clientWidth
    const bad: string[] = []
    if (document.documentElement.scrollWidth > w + 1) bad.push(`document scrollWidth ${document.documentElement.scrollWidth} > ${w}`)
    document.querySelectorAll('body *').forEach((el) => {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.right > w + 1 && getComputedStyle(el).position !== 'fixed') {
        bad.push(`${el.tagName.toLowerCase()}${el.getAttribute('data-testid') ? '[' + el.getAttribute('data-testid') + ']' : ''} right=${Math.round(r.right)}`)
      }
    })
    return bad.slice(0, 10)
  })
}

/** Returns visible buttons smaller than 44x44. */
export async function smallTargets(page: Page) {
  return page.evaluate(() => {
    const bad: string[] = []
    document.querySelectorAll('button, [role="radio"], [role="checkbox"], a[href], input, textarea').forEach((el) => {
      const r = el.getBoundingClientRect()
      const st = getComputedStyle(el)
      if (r.width === 0 || st.visibility === 'hidden' || st.display === 'none') return
      if (r.width < 43.5 || r.height < 43.5) bad.push(`${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 20)}" ${Math.round(r.width)}x${Math.round(r.height)}`)
    })
    return bad
  })
}

/** Pairs of visible elements inside `selector` whose boxes overlap (text running under a button). */
export async function overlaps(page: Page, selector: string, a: string, b: string) {
  return page.evaluate(({ selector, a, b }) => {
    const bad: string[] = []
    document.querySelectorAll(selector).forEach((root, i) => {
      const x = root.querySelector(a)?.getBoundingClientRect()
      const y = root.querySelector(b)?.getBoundingClientRect()
      if (x && y && x.left < y.right && y.left < x.right && x.top < y.bottom && y.top < x.bottom) bad.push(`#${i}`)
    })
    return bad
  }, { selector, a, b })
}
