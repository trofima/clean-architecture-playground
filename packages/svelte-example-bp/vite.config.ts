import adapter from '@sveltejs/adapter-static'
import {sveltekit} from '@sveltejs/kit/vite'
import tailwindcss from '@tailwindcss/vite'
import {playwright} from '@vitest/browser-playwright'
import {msw} from 'msw/vite'
import {defineConfig} from 'vitest/config'

// The orders come from the dummy backend (see ../dummy-backend), which must be started too
const proxy = {'/api': process.env.BACKEND_URL ?? 'http://localhost:3001'}

export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      // A single-page app: every URL gets the fallback page, and the router renders the page in the browser
      adapter: adapter({fallback: '200.html'}),
    }),
  ],
  server: {proxy},
  preview: {proxy},
  test: {
    expect: {requireAssertions: true},
    projects: [{
      // Components and runes run in a real browser, with the network mocked by Mock Service Worker
      extends: true,
      plugins: [msw({mode: 'worker-only'})],
      test: {
        name: 'client',
        include: ['src/**/*.svelte.spec.ts'],
        setupFiles: ['src/mocks/setup-browser.ts'],
        browser: {
          enabled: true,
          provider: playwright(),
          headless: true,
          instances: [{browser: 'chromium'}],
        },
      },
    }, {
      // Plain modules run in Node
      extends: true,
      test: {
        name: 'server',
        environment: 'node',
        include: ['src/**/*.spec.ts'],
        exclude: ['src/**/*.svelte.spec.ts'],
        setupFiles: ['src/mocks/setup-node.ts'],
      },
    }],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,svelte}'],
      exclude: ['src/**/*.spec.ts', 'src/mocks/**', 'src/**/*.d.ts', 'src/test/**'],
      // What only SvelteKit's real router runs (back and forward guarding, the catch-all redirect) is covered by e2e
      thresholds: {statements: 95, branches: 90, functions: 95, lines: 95},
    },
  },
})
