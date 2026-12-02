/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { execSync } from 'node:child_process'

// BASE is set by the GitHub Pages workflow (e.g. "/Memorize/"); local dev uses "/".
const base = process.env.BASE ?? '/'

// Shown at the bottom of Settings so a screenshot says which build a phone is running.
function buildLabel(): string {
  let commit = 'dev'
  try { commit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim() } catch { /* not a git checkout */ }
  return `${commit} · ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC`
}

export default defineConfig({
  base,
  define: { __BUILD__: JSON.stringify(buildLabel()) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // Silent background update: new version is used on the next launch, never mid-session.
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'icon.svg'],
      manifest: {
        name: 'Memorize',
        short_name: 'Memorize',
        description: 'Daily memory training: quick games plus spaced-repetition flashcards.',
        theme_color: '#15123a',
        background_color: '#0e0c26',
        display: 'standalone',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
      },
    }),
  ],
  test: { include: ['src/**/*.test.ts'] },
})
