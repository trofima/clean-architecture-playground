import {fileURLToPath, URL} from 'node:url'
import {defineConfig} from 'vitest/config'
import {playwright} from '@vitest/browser-playwright'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react(),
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
    include: ['src/**/*.spec.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.spec.{ts,tsx}',
        'src/main.tsx',
        'src/test-setup.ts',
        'src/vite-env.d.ts',
        'src/testing/**',
      ],
    },
  },
})
