import {defineConfig, devices} from '@playwright/test'

// End-to-end: the built app over the real dummy backend, which keeps its data in its .data directory
const port = 4305
const backendPort = 3005

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {...devices['Desktop Chrome'], baseURL: `http://localhost:${port}`, trace: 'on-first-retry'},
  webServer: [{
    command: 'npm start',
    cwd: '../dummy-backend',
    env: {PORT: String(backendPort), LATENCY: '300'},
    url: `http://localhost:${backendPort}/api/users/1`,
    reuseExistingServer: !process.env.CI,
  }, {
    // The dev server, so a page's code can be failed to load by its source path
    command: `npx vite dev --port ${port} --strictPort`,
    env: {BACKEND_URL: `http://localhost:${backendPort}`},
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  }],
})
