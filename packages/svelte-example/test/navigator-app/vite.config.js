import {sveltekit} from '@sveltejs/kit/vite'
import {defineConfig} from 'vite'

// A SvelteKit app with only the navigator in it, for its tests to drive in a real browser (see navigator.spec.js)
export default defineConfig({
  plugins: [sveltekit()],
})
