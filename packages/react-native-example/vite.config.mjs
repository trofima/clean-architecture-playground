import {createRequire} from 'node:module'
import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'

const require = createRequire(import.meta.url)
const webExtensions = ['.web.jsx', '.web.js', '.jsx', '.js', '.json']

// https://vite.dev/config/
export default defineConfig(({mode}) => ({
  plugins: [react()],
  define: {
    __DEV__: JSON.stringify(mode !== 'production'),
  },
  resolve: {
    alias: [
      {find: /^react-native$/, replacement: require.resolve('react-native-web')},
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
