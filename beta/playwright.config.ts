import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: '.',
  testMatch: 'beta.spec.ts',
  workers: 4,
  retries: 0,
  reporter: [['line']],
  use: { baseURL: 'http://localhost:4174', browserName: 'chromium', isMobile: false, hasTouch: true },
  webServer: { command: 'npm run preview', url: 'http://localhost:4174', reuseExistingServer: true, cwd: '..' },
})
