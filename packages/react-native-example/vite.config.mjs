import {createRequire} from 'node:module'
import {dirname} from 'node:path'
import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'

const require = createRequire(import.meta.url)
const reactDir = dirname(require.resolve('react/package.json'))
const reactDomDir = dirname(require.resolve('react-dom/package.json'))
const webExtensions = ['.web.jsx', '.web.js', '.jsx', '.js', '.json']

// https://vite.dev/config/
export default defineConfig(({mode}) => ({
  plugins: [react()],
  define: {
    global: 'globalThis',
    __DEV__: JSON.stringify(mode !== 'production'),
  },
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: [
      {find: /^react-native$/, replacement: require.resolve('react-native-web')},
      {find: /^react$/, replacement: reactDir},
      {find: /^react\/(.+)$/, replacement: `${reactDir}/$1`},
      {find: /^react-dom$/, replacement: reactDomDir},
      {find: /^react-dom\/(.+)$/, replacement: `${reactDomDir}/$1`},
    ],
    extensions: webExtensions,
  },
  optimizeDeps: {
    rolldownOptions: {
      resolve: {
        extensions: webExtensions,
      },
    },
  },
}))
