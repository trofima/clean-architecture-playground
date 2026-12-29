import config from '../vite.config.ts'

// Keep the app's plugins, jsdom environment and setup, but isolate the benchmark.
export default ({...config, test: {...config.test, include: ['bench/order.test.tsx']}})
