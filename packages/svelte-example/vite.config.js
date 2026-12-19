import adapter from '@sveltejs/adapter-static'
import {sveltekit} from '@sveltejs/kit/vite'
import tailwindcss from '@tailwindcss/vite'
import {playwright} from '@vitest/browser-playwright'
import {defineConfig} from 'vitest/config'

// The orders come from the dummy backend (see ../dummy-backend), which must be started too
const proxy = {'/api': 'http://localhost:3001'}

export default defineConfig({
  plugins: [tailwindcss(), sveltekit({
    // A single-page app: every URL is served the fallback page, and the router renders its page in the browser
    adapter: adapter({fallback: '200.html'}),
  })],
  server: {proxy},
  preview: {proxy},
  test: {
    projects: [{
      // Components and runes run in a real browser
      extends: true,
      test: {
        name: 'client',
        include: ['src/**/*.svelte.test.js'],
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
        include: ['src/**/*.test.js'],
        exclude: ['src/**/*.svelte.test.js'],
      },
    }],
  },
})
