import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {serve} from '@hono/node-server'
import {makeDummyBackend} from './src/app.js'
import {JsonOrderStore} from './storage/json-order-store.js'
import {JsonUserStore} from './storage/json-user-store.js'
import {SystemClock} from './storage/system-clock.js'
import {prepareDataDirectory} from './storage/data-directory.js'
import {makeHttpApp} from './http/app.js'

// The composition root: real stores and clock for the backend, the backend behind HTTP

const packageDirectory = fileURLToPath(new URL('.', import.meta.url))
const dataDirectory = join(packageDirectory, '.data')
await prepareDataDirectory({seedDirectory: join(packageDirectory, 'data'), dataDirectory})

const orderStore = new JsonOrderStore(join(dataDirectory, 'orders.json'))
const userStore = new JsonUserStore(join(dataDirectory, 'users.json'))
const clock = new SystemClock()
// A backend per request, presenting through that request's presenter
const makeBackend = (presenter) => makeDummyBackend({orderStore, userStore, clock, presenter})

const app = makeHttpApp({makeBackend, latency: Number(process.env.LATENCY ?? 600)})
serve({fetch: app.fetch, port: Number(process.env.PORT ?? 3001)}, ({port}) =>
  console.log(`Dummy backend is listening on http://localhost:${port}/api`))
