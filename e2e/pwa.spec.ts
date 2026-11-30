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
