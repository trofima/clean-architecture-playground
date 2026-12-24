import adapter from '@sveltejs/adapter-static'
import {sveltekit} from '@sveltejs/kit/vite'
import tailwindcss from '@tailwindcss/vite'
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
    coverage: {
      provider: 'v8',
      // Include the Flowbite hosts that connect the prompter and notifier to the UI.
      include: ['src/lib/**/*.js', 'src/lib/notifications/*.svelte'],
      exclude: ['src/lib/**/*.test.js', '**/test-fixtures.js'],
    },
    projects: [{
      // Run client-side effects in jsdom
      extends: true,
      resolve: {conditions: ['browser']},
      test: {
        name: 'client',
        environment: 'jsdom',
        include: ['src/**/*.svelte.test.js'],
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
