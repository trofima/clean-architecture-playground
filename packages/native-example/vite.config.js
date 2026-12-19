import {defineConfig} from 'vite'

// https://vite.dev/config/
export default defineConfig({
  server: {
    // The orders come from the dummy backend (see ../dummy-backend), which must be started too
    proxy: {'/api': 'http://localhost:3001'},
  },
})
