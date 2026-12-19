import {defineConfig} from 'vitest/config'
import {playwright} from '@vitest/browser-playwright'

// https://vite.dev/config/ · https://vitest.dev/guide/browser/
export default defineConfig({
  server: {
    // The server is the dummy backend (../dummy-backend), started on its own
    proxy: {'/api': 'http://localhost:3001'},
  },
  test: {
    // Components are tested in a real browser, as users run them
    browser: {
      enabled: true,
      headless: true,
      provider: playwright({
        // Dates and sums are formatted for the user's locale and time zone: tests pin them
        contextOptions: {locale: 'en-US', timezoneId: 'UTC'},
      }),
      instances: [{browser: 'chromium'}],
      screenshotFailures: false,
    },
    setupFiles: ['./test/setup.ts'],
    include: ['src/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts', 'src/main.ts'],
    },
  },
})
