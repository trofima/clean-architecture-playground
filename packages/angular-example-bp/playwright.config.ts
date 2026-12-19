import { defineConfig, devices } from '@playwright/test';

const port = 4300;
const backendPort = 3001;

export default defineConfig({
  testDir: './e2e',
  // The tests share one backend and change its data, so they run one at a time
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  reporter: process.env['CI'] ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // The dummy backend, which ng serve proxies /api to (see proxy.conf.json)
      command: 'npm start',
      cwd: '../dummy-backend',
      env: { PORT: String(backendPort) },
      url: `http://localhost:${backendPort}/api/users/1`,
      reuseExistingServer: !process.env['CI'],
    },
    {
      command: `npx ng serve --port ${port}`,
      url: `http://localhost:${port}`,
      reuseExistingServer: !process.env['CI'],
      timeout: 120_000,
    },
  ],
});
