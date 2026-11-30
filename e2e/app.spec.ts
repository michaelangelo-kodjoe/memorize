import { expect, test } from '@playwright/test'
import { overflow, playRunner, readStore, runWorkout, setDayOffset, setup, smallTargets } from './helpers'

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
  expect(s.sessions[0].results).toHaveLength(3)
  const areas = new Set(s.sessions[0].results.map((r: { area: string }) => r.area))
  expect(areas.size).toBe(3)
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
  for (let i = 0; i < 2; i++) {
    await page.getByTestId('show-answer').click()
    await page.getByTestId('rate-good').click()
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
  await expect(page.getByTestId('plan-chips').locator('span')).toHaveCount(5)
  await page.getByTestId('tab-settings').click()
  await page.getByTestId('session-length').getByRole('radio', { name: /^2/ }).click()
  await page.getByTestId('tab-today').click()
  await expect(page.getByTestId('plan-chips').locator('span')).toHaveCount(2)
  await page.getByTestId('tab-settings').click()
  await page.getByTestId('reset').click()
  await expect(page.getByRole('dialog')).toContainText('cannot be undone')
  await page.getByRole('button', { name: 'Cancel' }).click()
  expect((await readStore(page)).settings.sessionLength).toBe(2)
})

test('R18 streak counts days and resets after a gap', async ({ page }) => {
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
  await setDayOffset(page, 3)
  await page.reload()
  await expect(page.getByTestId('streak')).toContainText('0')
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
