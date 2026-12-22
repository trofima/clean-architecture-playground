import {fileURLToPath, URL} from 'node:url'
import {defineConfig} from 'vitest/config'
import {playwright} from '@vitest/browser-playwright'
import babel from '@rolldown/plugin-babel'
import {tanstackRouter} from '@tanstack/router-plugin/vite'
import react, {reactCompilerPreset} from '@vitejs/plugin-react'
import {msw} from 'msw/vite'

export default defineConfig(({mode}) => ({
  plugins: [
    // Routes come from src/routes, each page in a chunk of its own
    tanstackRouter({target: 'react', autoCodeSplitting: true}),
    react(),
    babel({presets: [reactCompilerPreset()]}),
    // Tests run in a real browser, with the network mocked by Mock Service Worker
    mode === 'test' && msw({mode: 'worker-only'}),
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
        'src/routeTree.gen.ts',
        'src/test-setup.ts',
        'src/vite-env.d.ts',
        'src/testing/**',
      ],
    },
  },
}))
