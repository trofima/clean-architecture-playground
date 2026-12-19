import {afterAll, afterEach, beforeAll, beforeEach} from 'vitest'
import {cleanup} from 'vitest-browser-svelte'
import {releaseHeldResponses} from '../test/network.ts'
import {backend} from './backend.ts'
import {onUnhandledFrame} from './unhandled.ts'
import {network} from './browser.ts'

beforeAll(() => network.start({quiet: true, onUnhandledFrame}))
beforeEach(() => backend.seed())
afterEach(() => {
  cleanup()
  releaseHeldResponses()
  network.resetHandlers()
})
afterAll(() => network.stop())
