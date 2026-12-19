import {afterAll, afterEach, beforeAll, beforeEach} from 'vitest'
import {releaseHeldResponses} from '../test/network.ts'
import {backend} from './backend.ts'
import {onUnhandledFrame} from './unhandled.ts'
import {network} from './node.ts'

beforeAll(() => network.listen({onUnhandledFrame}))
beforeEach(() => backend.seed())
afterEach(() => {
  releaseHeldResponses()
  network.resetHandlers()
})
afterAll(() => network.close())
