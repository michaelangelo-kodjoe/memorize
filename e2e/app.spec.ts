import { expect, test } from '@playwright/test'
import { overflow, overlaps, playCurrentGame, playRunner, readStore, runWorkout, setDayOffset, setup, smallTargets } from './helpers'

const errors: string[] = []
test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => { if (m.type() === 'error' && !/fonts\.(googleapis|gstatic)/.test(m.text())) errors.push(`console: ${m.text()}`) })
})
test.afterEach(() => { expect(errors, 'R22 no console errors').toEqual([]) })

test('R13 onboarding shows once, skip lands on Today', async ({ page }) => {
  await setup(page)
  await page.goto('/')
  await expect(page.getByTestId('onboarding')).toBeVisible()
  await page.getByTestId('onb-name').fill('Robin')
  await page.getByTestId('onb-next').click()
  await page.getByTestId('onb-next').click()
  await page.getByTestId('onb-skip-baseline').click()
  await expect(page.getByTestId('screen-today')).toBeVisible()
  await expect(page.getByText('Robin')).toBeVisible()
  await page.reload()
  await expect(page.getByTestId('screen-today')).toBeVisible()
  await expect(page.getByTestId('onboarding')).toHaveCount(0)
})

test('R13 baseline sets levels and finishes onboarding', async ({ page }) => {
  await setup(page)
  await page.goto('/')
  await page.getByTestId('onb-next').click()
  await page.getByTestId('onb-next').click()
  await page.getByTestId('onb-baseline').click()
  await playRunner(page, 1)
  await expect(page.getByTestId('screen-today')).toBeVisible()
  const s = await readStore(page)
  expect(s.profile.onboarded).toBe(true)
  expect(s.sessions).toHaveLength(1)
  expect(s.sessions[0].kind).toBe('baseline')
  expect(s.sessions[0].results).toHaveLength(3)
})

test('R1 R4 R6 R14 workout saves one session and updates Brain Map', async ({ page }) => {
  await setup(page, { onboarded: true })
  await page.goto('/')
  for (const a of ['wm', 'spatial', 'faces', 'facts']) await expect(page.getByTestId(`area-${a}`)).toBeVisible()
  await runWorkout(page, 1)
  const s = await readStore(page)
  expect(s.sessions).toHaveLength(1)
  expect(s.sessions[0].kind).toBe('workout')
  // R36: 3 games plus flashcards (a new user picks a starter deck in the workout).
  expect(s.sessions[0].results).toHaveLength(4)
  const areas = new Set(s.sessions[0].results.map((r: { area: string }) => r.area))
  expect(areas.size).toBe(4)
  expect(s.decks).toHaveLength(1)
  for (const r of s.sessions[0].results) {
    expect(Number.isFinite(r.perf)).toBe(true)
    expect(r.perf).toBeGreaterThanOrEqual(0)
    expect(r.perf).toBeLessThanOrEqual(1000)
  }
  const overall = Number(await page.getByTestId('overall-score').textContent())
  expect(overall).toBeGreaterThan(0)
  for (const a of areas) await expect(page.getByTestId(`area-since-${a}`)).toHaveText('Today')
  await page.reload()
  expect((await readStore(page)).sessions).toHaveLength(1)
  await expect(page.getByTestId('streak')).toContainText('1')
})

test('R2 perfect play raises the level', async ({ page }) => {
  await setup(page, { onboarded: true })
  await page.goto('/')
  await page.getByTestId('tab-games').click()
  await page.getByTestId('play-number-span').click()
  await playRunner(page, 1)
  const s = await readStore(page)
  expect(s.games['number-span'].level).toBeGreaterThan(1)
})

test('R10 R11 R9 free play of every game', async ({ page }) => {
  test.setTimeout(180_000)
  await setup(page, { onboarded: true, scale: 0.06 })
  await page.goto('/')
  for (const g of ['grid-recall', 'pair-flip', 'name-tag', 'nback']) {
    await page.getByTestId('tab-games').click()
    await page.getByTestId(`play-${g}`).click()
    await playRunner(page, 1)
  }
  const s = await readStore(page)
  for (const g of ['grid-recall', 'pair-flip', 'name-tag', 'nback']) expect(s.games[g]?.plays).toBe(1)
})

test('R12 R3 decks: create, add, edit, delete, review, due later', async ({ page }) => {
  await setup(page, { onboarded: true })
  await page.goto('/')
  await page.getByTestId('tab-decks').click()
  await expect(page.getByTestId('decks-empty')).toBeVisible()
  await page.getByTestId('new-deck').click()
  await page.getByTestId('deck-name').fill('Spanish')
  await page.getByTestId('deck-create').click()
  await page.getByTestId('add-card').click()
  for (const [f, b] of [['hola', 'hello'], ['gato', 'cat'], ['perro', 'dog']]) {
    await page.getByTestId('card-front-input').fill(f)
    await page.getByTestId('card-back-input').fill(b)
    await page.getByTestId('card-save-another').click()
  }
  await page.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByTestId('card-row')).toHaveCount(3)
  await page.getByTestId('card-row').first().locator('button').first().click()
  await page.getByTestId('card-back-input').fill('hi')
  await page.getByTestId('card-save').click()
  await expect(page.getByText('hi', { exact: true })).toBeVisible()
  await page.getByTestId('card-delete').last().click()
  await page.getByTestId('card-delete-confirm').click()
  await expect(page.getByTestId('card-row')).toHaveCount(2)

  // Review: both due today.
  await page.getByRole('button', { name: 'Decks' }).first().click()
  await expect(page.getByTestId('decks-due')).toHaveText('2 due')
  await page.getByTestId('review-due').click()
  await page.getByTestId('game-start').click()
  // Short answers are typed from memory (R33).
  for (let i = 0; i < 2; i++) {
    const answer = (await page.getByTestId('typed-form').getAttribute('data-answer'))!
    await page.getByTestId('answer-input').fill(answer.toUpperCase())
    await page.getByTestId('answer-check').click()
    await expect(page.getByTestId('quiz-feedback')).toHaveText('Correct!')
    await page.getByTestId('quiz-next').click()
  }
  await page.getByTestId('result-next').click()
  await page.getByTestId('summary-done').click()
  await expect(page.getByTestId('decks-due')).toHaveText('0 due')

  // Tomorrow they are due again and show up in the workout.
  await setDayOffset(page, 1)
  await page.reload()
  await page.getByTestId('tab-decks').click()
  await expect(page.getByTestId('decks-due')).toHaveText('2 due')
  await page.getByTestId('tab-today').click()
  await expect(page.getByTestId('plan-chips')).toContainText('My Decks')
})

test('R15 backup export, reset, import restores identical data; bad file rejected', async ({ page }) => {
  await setup(page, { onboarded: true })
  await page.goto('/')
  await page.getByTestId('tab-games').click()
  await page.getByTestId('play-grid-recall').click()
  await playRunner(page, 1)
  const before = await readStore(page)
  await page.getByTestId('tab-settings').click()
  const dl = page.waitForEvent('download')
  await page.getByTestId('export').click()
  const file = await (await dl).path()
  await page.getByTestId('reset').click()
  await page.getByTestId('reset-confirm').click()
  expect((await readStore(page)).sessions).toHaveLength(0)
  // After reset the app is back to onboarding; skip it to reach Settings again.
  await page.getByTestId('onb-skip').click()
  await page.getByTestId('tab-settings').click()
  await page.getByTestId('import-file').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"nope":1}') })
  await expect(page.getByTestId('import-msg')).toContainText('not a Memorize backup')
  await page.getByTestId('import-file').setInputFiles(file!)
  await expect(page.getByRole('dialog')).toContainText('replaces everything')
  await page.getByTestId('import-confirm').click()
  await expect(page.getByTestId('import-msg')).toContainText('Restored 1 sessions')
  const after = await readStore(page)
  expect(after).toEqual(before)
})

test('R16 progress empty state and filled state', async ({ page }) => {
  await setup(page, { onboarded: true })
  await page.goto('/')
  await page.getByTestId('tab-progress').click()
  await expect(page.getByTestId('progress-empty')).toBeVisible()
  await page.getByTestId('tab-games').click()
  await page.getByTestId('play-pair-flip').click()
  await playRunner(page, 1)
  await page.getByTestId('tab-progress').click()
  await expect(page.getByTestId('trend-chart')).toBeVisible()
  await expect(page.getByTestId('area-breakdown')).toBeVisible()
  await expect(page.getByTestId('bests')).toContainText('Pair Flip')
})

test('R17 session length changes workout size; reset needs confirm', async ({ page }) => {
  await setup(page, { onboarded: true })
  await page.goto('/')
  await page.getByTestId('tab-settings').click()
  await page.getByTestId('session-length').getByRole('radio', { name: /^5/ }).click()
  await page.getByTestId('tab-today').click()
  // Games plus flashcards on top (no decks yet, so the workout will offer one).
  await expect(page.getByTestId('plan-chips').locator('span')).toHaveCount(6)
  await expect(page.getByTestId('plan-chips')).toContainText('My Decks')
  await page.getByTestId('tab-settings').click()
  await page.getByTestId('session-length').getByRole('radio', { name: /^2/ }).click()
  await page.getByTestId('tab-today').click()
  await expect(page.getByTestId('plan-chips').locator('span')).toHaveCount(3)
  await page.getByTestId('tab-settings').click()
  await page.getByTestId('reset').click()
  await expect(page.getByRole('dialog')).toContainText('cannot be undone')
  await page.getByRole('button', { name: 'Cancel' }).click()
  expect((await readStore(page)).settings.sessionLength).toBe(2)
})

test('R18 R30 streak counts days, resets after a gap, and shows details', async ({ page }) => {
  test.setTimeout(120_000)
  await setup(page, { onboarded: true, scale: 0.05 })
  await page.goto('/')
  for (const day of [0, 1]) {
    await setDayOffset(page, day)
    await page.reload()
    await page.getByTestId('tab-games').click()
    await page.getByTestId('play-pair-flip').click()
    await playRunner(page, 1)
  }
  await page.getByTestId('tab-today').click()
  await expect(page.getByTestId('streak')).toContainText('2')
  // R30: the badge opens streak details.
  await page.getByTestId('streak').click()
  await expect(page.getByTestId('streak-current')).toHaveText('2')
  await expect(page.getByTestId('streak-best')).toHaveText('2')
  await expect(page.getByTestId('streak-status')).toContainText('You trained today')
  await expect(page.getByTestId('streak-day')).toHaveCount(28)
  await expect(page.locator('[data-testid=streak-day][data-trained=true]')).toHaveCount(2)
  await page.keyboard.press('Escape')
  await setDayOffset(page, 3)
  await page.reload()
  await expect(page.getByTestId('streak')).toContainText('0')
  await page.getByTestId('streak').click()
  await expect(page.getByTestId('streak-current')).toHaveText('0')
  await expect(page.getByTestId('streak-best')).toHaveText('2')
  await expect(page.getByTestId('streak-status')).toContainText('start a new streak')
})

for (const width of [320, 375]) {
  test(`R19 R20 no overflow and 44px targets at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 })
    await setup(page)
    await page.goto('/')
    expect(await overflow(page), 'onboarding overflow').toEqual([])
    expect(await smallTargets(page), 'onboarding targets').toEqual([])
    await page.getByTestId('onb-skip').click()
    for (const t of ['today', 'games', 'decks', 'progress', 'settings']) {
      await page.getByTestId(`tab-${t}`).click()
      await page.waitForTimeout(100)
      expect(await overflow(page), `${t} overflow`).toEqual([])
      expect(await smallTargets(page), `${t} targets`).toEqual([])
    }
    await page.getByTestId('tab-games').click()
    await page.getByTestId('play-pair-flip').click()
    await page.getByTestId('game-start').click()
    expect(await overflow(page), 'game overflow').toEqual([])
    expect(await smallTargets(page), 'game targets').toEqual([])
  })
}

test('R25 about explains what games can and cannot do', async ({ page }) => {
  await setup(page, { onboarded: true })
  await page.goto('/')
  await page.getByTestId('tab-settings').click()
  await page.getByTestId('open-about').click()
  await expect(page.getByTestId('about')).toContainText('Games train the games')
  await expect(page.getByTestId('about')).toContainText('spaced repetition')
})

test('regression: typing key by key in a sheet keeps focus (beta D1)', async ({ page }) => {
  await setup(page, { onboarded: true })
  await page.goto('/')
  await page.getByTestId('tab-decks').click()
  await page.getByTestId('new-deck').click()
  await page.getByTestId('deck-name').click()
  await page.keyboard.type('Work people')
  await expect(page.getByTestId('deck-name')).toHaveValue('Work people')
  await page.getByTestId('deck-create').click()
  await page.getByTestId('add-card').click()
  await page.getByTestId('card-front-input').click()
  await page.keyboard.type('¿Dónde está?')
  await expect(page.getByTestId('card-front-input')).toHaveValue('¿Dónde está?')
})

test('regression: Enter on a focused number key types it, not submits (beta D2)', async ({ page }) => {
  await setup(page, { onboarded: true, scale: 0.3 })
  await page.goto('/')
  await page.getByTestId('tab-games').click()
  await page.getByTestId('play-number-span').click()
  await page.getByTestId('game-start').click()
  await page.getByTestId('span-answer').waitFor({ timeout: 15_000 })
  await page.getByTestId('key-5').focus()
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('span-answer')).toHaveText('5')
})

test('regression: arrow keys move settings radio groups (beta D14)', async ({ page }) => {
  await setup(page, { onboarded: true })
  await page.goto('/')
  await page.getByTestId('tab-settings').click()
  await page.getByTestId('session-length').getByRole('radio', { checked: true }).focus()
  await page.keyboard.press('ArrowRight')
  expect((await readStore(page)).settings.sessionLength).toBe(5)
  await expect(page.getByTestId('session-length').getByRole('radio', { name: /^5/ })).toBeFocused()
})

test('regression: double tap on Finish does not skip the summary (beta p08)', async ({ page }) => {
  await setup(page, { onboarded: true })
  await page.goto('/')
  await page.getByTestId('tab-games').click()
  await page.getByTestId('play-pair-flip').click()
  await page.getByTestId('game-start').click()
  const { playCurrentGame } = await import('./helpers')
  await playCurrentGame(page, 1)
  await page.getByTestId('result-next').dblclick()
  await expect(page.getByTestId('summary')).toBeVisible()
  expect((await readStore(page)).sessions).toHaveLength(1)
  // Double tap on Done must not start a game from the list underneath.
  // Pause first: clicks in quick succession at one spot keep counting up (detail 3, 4).
  await page.waitForTimeout(700)
  await page.getByTestId('summary-done').dblclick()
  await expect(page.getByTestId('screen-games')).toBeVisible()
  await expect(page.getByTestId('runner')).toHaveCount(0)
})

test('R26 text size slider scales text, persists, and fits at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await setup(page, { onboarded: true })
  await page.goto('/')
  await page.getByTestId('tab-settings').click()
  const slider = page.getByRole('slider', { name: 'Text Size' })
  await expect(slider).toHaveValue('1')
  await expect(page.getByTestId('text-size-value')).toHaveText('Default')
  // One line per size, each under the thumb's centre at that stop.
  const stops = page.getByTestId('text-size-stop')
  await expect(stops).toHaveCount(4)
  const xs = await stops.evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return r.left + r.width / 2 }))
  const box = (await slider.boundingBox())!
  const thumb = await page.evaluate(() => 1.5 * parseFloat(getComputedStyle(document.documentElement).fontSize))
  xs.forEach((x, i) => expect(Math.abs(x - (box.x + thumb / 2 + (i / 3) * (box.width - thumb)))).toBeLessThan(1.5))
  expect(xs[3] - xs[0]).toBeGreaterThan(box.width / 2)
  await slider.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(page.getByTestId('text-size-value')).toHaveText('Largest')
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).fontSize)).toBe('20.8px')
  expect((await readStore(page)).settings.textSize).toBe('largest')
  await page.reload()
  expect(await page.evaluate(() => document.documentElement.style.fontSize)).toBe('130%')
  for (const t of ['today', 'games', 'decks', 'progress', 'settings']) {
    await page.getByTestId(`tab-${t}`).click()
    expect(await overflow(page), `${t} overflow at Largest`).toEqual([])
  }
  await page.getByRole('slider', { name: 'Text Size' }).fill('0')
  await expect(page.getByTestId('text-size-value')).toHaveText('Small')
  expect(await page.evaluate(() => document.documentElement.style.fontSize)).toBe('90%')
})

test('R27 Memory Score shows out of 1000 with an explanation', async ({ page }) => {
  await setup(page, { onboarded: true })
  await page.goto('/')
  await expect(page.getByTestId('screen-today')).toContainText('/ 1000')
  await page.getByRole('button', { name: 'What is the Memory Score?' }).click()
  await expect(page.getByRole('dialog')).toContainText('Out of 1000')
  await expect(page.getByRole('dialog')).toContainText('level you reach')
  await page.keyboard.press('Escape')
  await page.getByTestId('tab-settings').click()
  await page.getByTestId('open-about').click()
  await expect(page.getByRole('dialog').getByTestId('score-help')).toBeVisible()
})

test('R28 R29 decks guide and starter decks', async ({ page }) => {
  await setup(page, { onboarded: true })
  await page.goto('/')
  await page.getByTestId('tab-decks').click()
  await expect(page.getByTestId('decks-guide')).toContainText('spaced repetition')
  await page.getByTestId('browse-starter').click()
  await expect(page.getByTestId('starter-deck')).toHaveCount(33)
  for (const t of ['First Aid & Safety', 'Money Basics', 'Life Admin & Rights', 'Digital Safety & Tech', 'Home, Car & Kitchen', 'US Civics & Government', 'World Knowledge', 'Everyday Science & Health']) {
    await expect(page.getByTestId('screen-starter')).toContainText(t)
  }
  const firstAid = page.getByTestId('starter-deck').filter({ hasText: 'First Aid Basics' })
  await firstAid.getByTestId('starter-preview').click()
  await expect(firstAid.getByTestId('starter-example')).toHaveCount(3)
  // Examples show questions only, never answers.
  await expect(firstAid).not.toContainText('call 911')
  await firstAid.getByTestId('starter-add').click()
  await expect(firstAid.getByTestId('starter-open')).toBeVisible()
  const s = await readStore(page)
  expect(s.decks).toHaveLength(1)
  expect(s.decks[0].starter).toBe('first-aid')
  expect(s.cards).toHaveLength(37)
  const dues = s.cards.map((c: { due: string }) => c.due).sort()
  expect(dues.filter((d: string) => d === dues[0])).toHaveLength(10)
  // A second deck shares the same 10-a-day limit instead of adding 10 more today.
  await page.getByTestId('starter-deck').filter({ hasText: 'Money Basics' }).getByTestId('starter-add').click()
  const s2 = await readStore(page)
  const perDay = new Map<string, number>()
  for (const c of s2.cards as { due: string }[]) perDay.set(c.due, (perDay.get(c.due) ?? 0) + 1)
  expect(Math.max(...perDay.values())).toBe(10)
  expect(perDay.size).toBe(Math.ceil((37 + 30) / 10))
  await page.getByTestId('starter-back').click()
  await expect(page.getByTestId('decks-due')).toHaveText('10 due')
  await page.getByTestId('decks-help').click()
  await expect(page.getByRole('dialog').getByTestId('decks-guide')).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByTestId('tab-today').click()
  await expect(page.getByTestId('plan-chips')).toContainText('My Decks')
  expect(await overflow(page)).toEqual([])
})

test('R31 R32 R33 new cards: study first, think first, choose, sure or guess; misses return and count', async ({ page }) => {
  await setup(page, { onboarded: true })
  await page.goto('/')
  await page.getByTestId('tab-decks').click()
  await page.getByTestId('browse-starter').click()
  await page.getByTestId('starter-deck').filter({ hasText: 'Money Basics' }).getByTestId('starter-add').click()
  await page.getByTestId('starter-open').first().click()
  // Deck view hides answers of cards not studied yet.
  await expect(page.getByTestId('card-back-hidden')).toHaveCount(30)
  await page.getByTestId('tab-decks').click()
  await page.getByTestId('review-due').click()
  const intro = page.getByRole('button', { name: /^(Start|Begin|Play)/ })
  if (await intro.count()) await intro.first().click()
  // First batch: 5 study steps, each showing the answer with Got It.
  const studied: string[] = []
  for (let i = 0; i < 5; i++) {
    await expect(page.getByTestId('study-label')).toBeVisible()
    await expect(page.getByTestId('card-back')).toBeVisible()
    studied.push((await page.getByTestId('card-front').textContent())!)
    await page.getByTestId('got-it').click()
  }
  // Then the same 5 are quizzed front-only. Long answers: think first, then 4 choices (R32, R33).
  await expect(page.getByTestId('card-back')).toHaveCount(0)
  await expect(page.getByTestId('choice')).toHaveCount(0)
  const first = (await page.getByTestId('card-front').textContent())!
  expect(first).toBe(studied[0])
  await page.getByTestId('think-first').click()
  await expect(page.getByTestId('choice')).toHaveCount(4)
  // A wrong pick shows the right answer, and the card comes back a few cards later without a lapse.
  await page.locator('[data-testid="choice"][data-correct="false"]').first().click()
  await expect(page.getByTestId('quiz-feedback')).toContainText('come back later')
  await expect(page.locator('[data-testid="choice"][data-correct="true"]')).toHaveClass(/bg-good/)
  await page.getByTestId('quiz-next').click()
  const answerRight = async (sure: boolean) => {
    await page.getByTestId('think-first').click()
    await page.locator('[data-testid="choice"][data-correct="true"]').click()
    await expect(page.getByTestId('quiz-feedback')).toContainText('Did you know it, or guess?')
    await page.getByTestId(sure ? 'confidence-sure' : 'confidence-guess').click()
  }
  const seen: string[] = []
  for (let i = 0; i < 5; i++) {
    const f = (await page.getByTestId('card-front').textContent())!
    seen.push(f)
    if (f === first) break
    await answerRight(true)
  }
  expect(seen).toContain(first)
  const s = await readStore(page)
  const missed = s.cards.find((c: { front: string }) => c.front === first)
  expect(missed.lapses).toBe(0)
  expect(missed.studied).toBe(true)
  // Right but guessed counts as a miss: the card comes back again.
  await answerRight(false)
  let back = false
  for (let i = 0; i < 12 && !back; i++) {
    if (await page.getByTestId('got-it').count()) { await page.getByTestId('got-it').click(); continue }
    if ((await page.getByTestId('card-front').textContent()) === first) back = true
    else await answerRight(true)
  }
  expect(back).toBe(true)
  // Finish the review; the first wrong pick lowers accuracy below 100%.
  await playCurrentGame(page, 1)
  await playRunner(page, 1)
  const after = await readStore(page)
  const acc = after.sessions.at(-1).results[0].accuracy
  expect(acc).toBeGreaterThan(0)
  expect(acc).toBeLessThan(1)
})

test('R33 short answers are typed from memory, with fair matching', async ({ page }) => {
  await setup(page, { onboarded: true })
  await page.goto('/')
  await page.getByTestId('tab-decks').click()
  await page.getByTestId('browse-starter').click()
  await page.getByTestId('starter-deck').filter({ hasText: 'US State Capitals' }).getByTestId('starter-add').click()
  await page.getByTestId('starter-back').click()
  await page.getByTestId('review-due').click()
  await page.getByTestId('game-start').click()
  for (let i = 0; i < 5; i++) await page.getByTestId('got-it').click()
  await expect(page.getByTestId('choice')).toHaveCount(0)
  await expect(page.getByTestId('answer-input')).toBeFocused()
  // Wrong: the answer is revealed and the card will return.
  await page.getByTestId('answer-input').fill('Springfield, nope')
  await page.getByTestId('answer-check').click()
  await expect(page.getByTestId('quiz-feedback')).toContainText('Not quite')
  await expect(page.getByTestId('card-back')).toBeVisible()
  await page.getByTestId('quiz-next').click()
  // Lowercase with a one-letter typo still counts.
  const answer = (await page.getByTestId('typed-form').getAttribute('data-answer'))!
  const typo = answer.length >= 5 ? answer.toLowerCase().slice(0, -1) : answer.toLowerCase()
  await page.getByTestId('answer-input').fill(typo)
  await page.getByTestId('answer-check').click()
  await expect(page.getByTestId('quiz-feedback')).toContainText('Correct')
  await page.getByTestId('quiz-next').click()
  // "I Don't Know" reveals the answer and counts as a miss.
  await page.getByTestId('answer-unknown').click()
  await expect(page.getByTestId('quiz-feedback')).toContainText('Not quite')
})

test('R35 back stays reachable on long screens (starter decks, deck detail) at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await setup(page, { onboarded: true })
  await page.goto('/')
  await page.getByTestId('tab-decks').click()
  await page.getByTestId('browse-starter').click()
  await expect(page.getByTestId('starter-deck')).toHaveCount(33)
  expect(await overflow(page)).toEqual([])
  // Long deck names never run under the Add button, even with the largest text.
  await page.evaluate(() => { document.documentElement.style.fontSize = '130%' })
  expect(await overflow(page)).toEqual([])
  expect(await overlaps(page, '[data-testid="starter-deck"]', '[data-testid="starter-name"]', '[data-testid="starter-add"]')).toEqual([])
  await page.evaluate(() => { document.documentElement.style.fontSize = '' })
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const back = page.getByTestId('starter-back')
  const box = (await back.boundingBox())!
  expect(box.y).toBeGreaterThanOrEqual(0)
  expect(box.y).toBeLessThan(60)
  // Add a deck from the bottom, open it, scroll its long card list, and go back.
  await page.getByTestId('starter-add').last().click()
  await page.getByTestId('starter-open').last().click()
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const deckBack = (await page.getByTestId('deck-back').boundingBox())!
  expect(deckBack.y).toBeLessThan(60)
  await page.getByTestId('deck-back').click()
  await expect(page.getByTestId('screen-decks')).toBeVisible()
  await page.getByTestId('browse-starter').click()
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await back.click()
  await expect(page.getByTestId('screen-decks')).toBeVisible()
})

test('R36 flashcards join the daily workout on top of the games; "Not Today" does not count', async ({ page }) => {
  await setup(page, { onboarded: true })
  await page.goto('/')
  await expect(page.getByTestId('screen-today')).toContainText('3 games + flashcards')
  await page.getByTestId('start-workout').click()
  // Play the 3 games, then the flashcards step asks for a deck.
  for (let i = 0; i < 3; i++) {
    await page.getByTestId('game-start').click()
    await playCurrentGame(page, 1)
    await page.getByTestId('result-next').click()
    if (await page.getByTestId('breather-skip').count()) await page.getByTestId('breather-skip').click()
  }
  await page.getByTestId('game-start').click()
  await expect(page.locator('[data-step="pick-deck"]')).toBeVisible()
  await expect(page.getByTestId('pick-deck')).toHaveCount(33)
  await page.setViewportSize({ width: 320, height: 640 })
  expect(await overflow(page)).toEqual([])
  expect(await smallTargets(page)).toEqual([])
  await page.getByTestId('pick-deck-skip').click()
  await page.getByTestId('summary-done').click()
  const s = await readStore(page)
  expect(s.sessions[0].results).toHaveLength(3)
  expect(s.decks).toHaveLength(0)
})

test('R37 every screen can scroll and the tab bar sits at the bottom', async ({ page }) => {
  await page.setViewportSize({ width: 402, height: 812 })
  await setup(page, { onboarded: true })
  await page.goto('./')
  for (const tab of ['Today', 'Games', 'Settings']) {
    await page.locator('nav[aria-label="Main"]').getByText(tab, { exact: true }).click()
    const m = await page.evaluate(() => ({ scroll: document.documentElement.scrollHeight, inner: innerHeight }))
    expect(m.scroll, tab).toBeGreaterThan(m.inner)
  }
  expect(await page.locator('nav[aria-label="Main"]').evaluate((n) => n.getBoundingClientRect().bottom)).toBe(812)
})

test('R38 Settings shows the build version', async ({ page }) => {
  await setup(page, { onboarded: true })
  await page.goto('./')
  await page.locator('nav[aria-label="Main"]').getByText('Settings', { exact: true }).click()
  await expect(page.getByTestId('build-label')).toHaveText(/^Version (\d+|dev)$/)
})

test('R39 title bar stays at the top while the content scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 600 })
  await setup(page, { onboarded: true })
  await page.goto('./')
  for (const tab of ['Today', 'Games', 'Settings']) {
    await page.locator('nav[aria-label="Main"]').getByText(tab, { exact: true }).click()
    await page.evaluate(() => window.scrollTo(0, 400))
    const header = page.getByTestId('screen-header')
    expect((await header.boundingBox())!.y, tab).toBe(0)
    await expect(header.locator('h1'), tab).toBeInViewport()
  }
})
