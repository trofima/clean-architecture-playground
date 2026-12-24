import '@testing-library/jest-dom/vitest'
import {afterAll, afterEach, beforeAll, beforeEach} from 'vitest'
import {backend, network, onUnhandledFrame, releaseHeldResponses} from './testing/backend'

beforeAll(() => network.listen({onUnhandledFrame}))
beforeEach(() => backend.seed())
afterEach(() => {
  releaseHeldResponses()
  network.resetHandlers()
  network.events.removeAllListeners()
})
afterAll(() => network.close())

if (typeof window !== 'undefined' && !window.matchMedia)
  window.matchMedia = (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })

if (typeof globalThis.ResizeObserver === 'undefined')
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }

window.scrollTo = () => {}
HTMLElement.prototype.scrollIntoView = () => {}
