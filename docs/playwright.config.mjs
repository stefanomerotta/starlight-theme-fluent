import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: 'http://127.0.0.1:45437',
    viewport: { width: 1440, height: 900 },
  },
  webServer: {
    command: 'astro preview --host 127.0.0.1 --port 45437',
    url: 'http://127.0.0.1:45437',
    reuseExistingServer: false,
  },
})