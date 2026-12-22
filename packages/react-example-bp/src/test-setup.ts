import '@mantine/core/styles.css'
import '@mantine/notifications/styles.css'
import './app.css'
import 'vitest-browser-react'
import {afterAll, afterEach, beforeAll, beforeEach} from 'vitest'
import {backend, network, onUnhandledFrame, releaseHeldResponses} from './testing/backend'

beforeAll(() => network.start({quiet: true, onUnhandledFrame}))
beforeEach(() => backend.seed())
afterEach(() => {
  releaseHeldResponses()
  network.resetHandlers()
  network.events.removeAllListeners()
})
afterAll(() => network.stop())
