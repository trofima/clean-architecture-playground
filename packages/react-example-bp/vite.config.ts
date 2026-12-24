import {fileURLToPath, URL} from 'node:url'
import {defineConfig} from 'vitest/config'
import babel from '@rolldown/plugin-babel'
import {tanstackRouter} from '@tanstack/router-plugin/vite'
import react, {reactCompilerPreset} from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    // Routes come from src/routes, each page in a chunk of its own
    tanstackRouter({target: 'react', autoCodeSplitting: true}),
    react(),
    babel({presets: [reactCompilerPreset()]}),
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
    environment: 'jsdom',
    globals: true,
    restoreMocks: true,
    unstubGlobals: true,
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
})
