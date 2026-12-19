import {defineConfig, devices} from '@playwright/test'

// Tests what only SvelteKit's router in a real browser can show: the navigator, driven in an app of its own
// (test/navigator-app). Unit and component tests run in Vitest (see vite.config.js).
const port = 5299

export default defineConfig({
  testDir: 'src',
  testMatch: '**/*.spec.js',
  forbidOnly: Boolean(process.env.CI),
  use: {...devices['Desktop Chrome'], baseURL: `http://localhost:${port}`},
  webServer: {
    command: `npx vite dev test/navigator-app --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
  },
})
