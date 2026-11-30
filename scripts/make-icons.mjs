// Renders public/icon.svg to the PNG sizes the web manifest and iOS need.
import { chromium } from '@playwright/test'
import { readFileSync } from 'node:fs'

const svg = readFileSync('public/icon.svg', 'utf8')
const browser = await chromium.launch()
for (const size of [192, 512, 180]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } })
  await page.setContent(`<style>*{margin:0}svg{width:${size}px;height:${size}px;display:block}</style>${svg}`)
  const name = size === 180 ? 'apple-touch-icon.png' : `icon-${size}.png`
  await page.screenshot({ path: `public/${name}`, omitBackground: true })
}
await browser.close()
