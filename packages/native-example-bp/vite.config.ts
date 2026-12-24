import {defineConfig} from 'vitest/config'
import {playwright} from '@vitest/browser-playwright'

const nodeTests = ['src/api/**/*.test.ts', 'src/services/router.test.ts', 'src/shared/formatters.test.ts']

export default defineConfig({
  server: {
    // The server is the dummy backend (../dummy-backend), started on its own
    proxy: {'/api': 'http://localhost:3001'},
  },
  test: {
    projects: [
      {
        test: {name: 'node', environment: 'node', include: nodeTests},
      },
      {
        test: {
          name: 'browser',
          include: ['src/**/*.test.ts'],
          exclude: nodeTests,
          setupFiles: ['./test/setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({contextOptions: {locale: 'en-US', timezoneId: 'UTC'}}),
            instances: [{browser: 'chromium'}],
            screenshotFailures: false,
          },
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.test.ts', 'src/main.ts'],
    },
  },
})
