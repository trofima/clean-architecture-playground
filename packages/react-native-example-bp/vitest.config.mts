import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {defineConfig} from 'vitest/config'
import react from '@vitejs/plugin-react'

const require = createRequire(import.meta.url)

export default defineConfig({
  plugins: [react()],
  define: {
    __DEV__: JSON.stringify(true),
  },
  resolve: {
    alias: [
      {find: '@', replacement: fileURLToPath(new URL('./src', import.meta.url))},
      {find: /^react-native$/, replacement: require.resolve('react-native-web')},
      {find: /^react-native-paper$/, replacement: require.resolve('react-native-paper/lib/module/index.js')},
      {find: /^react-native-safe-area-context$/, replacement: require.resolve('react-native-safe-area-context/lib/module/index.js')},
    ],
    extensions: ['.web.tsx', '.web.ts', '.web.jsx', '.web.js', '.tsx', '.ts', '.jsx', '.js', '.json'],
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    server: {
      deps: {
        inline: [/react-native-paper/, /react-native-safe-area-context/, /@expo\/vector-icons/, /react-native-web/],
      },
    },
  },
})
