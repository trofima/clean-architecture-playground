import {fileURLToPath, URL} from 'node:url'
import {defineConfig} from 'vitest/config'
import {playwright} from '@vitest/browser-playwright'
import vue from '@vitejs/plugin-vue'

const unitTests = [
  'src/orders/data-access/orders-api.spec.ts',
  'src/orders/data-access/order-schemas.spec.ts',
  'src/shared/formatters.spec.ts',
  'src/shared/ui.store.spec.ts',
]

export default defineConfig({
  plugins: [
    vue(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
  test: {
    projects: [{
      extends: true,
      test: {name: 'unit', environment: 'node', include: unitTests},
    }, {
      extends: true,
      test: {
        name: 'components',
        include: ['src/**/*.spec.ts'],
        exclude: unitTests,
        setupFiles: ['./src/test-setup.ts'],
        browser: {
          enabled: true,
          headless: true,
          provider: playwright({
            contextOptions: {locale: 'en-US', timezoneId: 'UTC'},
          }),
          instances: [{browser: 'chromium'}],
          screenshotFailures: false,
        },
      },
    }],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,vue}'],
      exclude: [
        'src/**/*.spec.ts',
        'src/main.ts',
        'src/test-setup.ts',
        'src/vite-env.d.ts',
        'src/testing/**',
      ],
    },
  },
})
