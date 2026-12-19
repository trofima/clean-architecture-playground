import {defineConfig, devices} from '@playwright/test'

const port = 4301
const backendPort = 3001

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'on-first-retry',
  },
  projects: [{name: 'chromium', use: {...devices['Desktop Chrome']}}],
  webServer: [
    {
      command: 'npm start',
      cwd: '../dummy-backend',
      env: {PORT: String(backendPort)},
      url: `http://localhost:${backendPort}/api/users/1`,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `npx vite --port ${port} --strictPort`,
      url: `http://localhost:${port}`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
    },
  ],
})
