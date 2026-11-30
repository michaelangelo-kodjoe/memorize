import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  retries: 0,
  use: { baseURL: 'http://localhost:4174', ...devices['iPhone 13'], browserName: 'chromium' },
  webServer: { command: 'npm run preview', url: 'http://localhost:4174', reuseExistingServer: true },
})
