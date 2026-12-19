import {fileURLToPath, URL} from 'node:url'
import {defineConfig} from 'vitest/config'
import {playwright} from '@vitest/browser-playwright'
import vue from '@vitejs/plugin-vue'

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
    browser: {
      enabled: true,
      headless: true,
      provider: playwright({
        contextOptions: {locale: 'en-US', timezoneId: 'UTC'},
      }),
      instances: [{browser: 'chromium'}],
      screenshotFailures: false,
    },
    setupFiles: ['./src/test-setup.ts'],
    include: ['src/**/*.spec.ts'],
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
