import { expect, test } from '@playwright/test'
import { setup } from './helpers'

test('R21 manifest + service worker; loads offline after first visit', async ({ page, context }) => {
  await setup(page, { onboarded: true })
  await page.goto('/')
  const manifest = await page.evaluate(async () => {
    const href = document.querySelector('link[rel="manifest"]')?.getAttribute('href')
    return href ? (await fetch(href)).json() : null
  })
  expect(manifest?.name).toBe('Memorize')
  await page.waitForFunction(async () => (await navigator.serviceWorker.ready).active?.state === 'activated', null, { timeout: 20_000 })
  await page.reload() // let the SW control the page
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByTestId('screen-today')).toBeVisible()
  await page.getByTestId('tab-games').click()
  await page.getByTestId('play-pair-flip').click()
  await expect(page.getByTestId('game-intro')).toBeVisible()
  await context.setOffline(false)
})

test('R21 all content works offline: starter decks, charts, bundled fonts', async ({ page, context }) => {
  const external: string[] = []
  page.on('request', (r) => { if (!r.url().startsWith('http://localhost')) external.push(r.url()) })
  await setup(page, { onboarded: true })
  await page.goto('/')
  await page.waitForFunction(async () => (await navigator.serviceWorker.ready).active?.state === 'activated', null, { timeout: 20_000 })
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  // Starter decks were never opened online: their content must come from the precache.
  await page.getByTestId('tab-decks').click()
  await page.getByTestId('browse-starter').click()
  await expect(page.getByTestId('starter-deck')).toHaveCount(33)
  await page.getByTestId('starter-add').first().click()
  await expect(page.getByTestId('starter-open').first()).toBeVisible()
  await page.getByTestId('tab-progress').click()
  await expect(page.getByTestId('screen-progress')).toBeVisible()
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready
    // check() alone returns true for unknown families, so also require a face of each family to have loaded.
    return ['Nunito', 'Fredoka'].map((f) => [...document.fonts].some((x) => x.family.replace(/"/g, '') === f && x.status === 'loaded'))
  })
  expect(fonts).toEqual([true, true])
  expect(external, 'no requests leave the app').toEqual([])
  await context.setOffline(false)
})
