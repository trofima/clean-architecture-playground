import type {BeforeNavigate} from '$app/navigation'
import {vi} from 'vitest'

// Stand-ins for SvelteKit's router: specs mock $app/navigation and $app/state with them, and drive navigations
// through the beforeNavigate callbacks registered:
//   vi.mock('$app/navigation', async () => (await import('…/kit-mocks.ts')).mockNavigation())
//   vi.mock('$app/state', async () => ({page: (await import('…/kit-mocks.ts')).kit.page}))
export const kit = {
  goto: vi.fn(async (_url: string | URL, _options?: object) => {}),
  preloadCode: vi.fn(async (_route: string) => {}),
  beforeNavigateCallbacks: [] as Array<(navigation: BeforeNavigate) => void>,
  page: {state: {} as App.PageState},
}

export const mockNavigation = () => ({
  goto: kit.goto,
  preloadCode: kit.preloadCode,
  beforeNavigate: (callback: (navigation: BeforeNavigate) => void) => kit.beforeNavigateCallbacks.push(callback),
})

export const resetKit = () => {
  kit.goto.mockReset().mockResolvedValue(undefined)
  kit.preloadCode.mockReset().mockResolvedValue(undefined)
  kit.beforeNavigateCallbacks.length = 0
  kit.page.state = {}
}

// Navigates as SvelteKit would, through the callbacks: answers whether it was cancelled
export const navigate = ({to, ...navigation}: {type: BeforeNavigate['type'], to?: string, delta?: number, willUnload?: boolean}) => {
  const cancel = vi.fn()
  const target = to ? {url: new URL(to, location.href), params: {}, route: {id: null}} : null
  for (const callback of kit.beforeNavigateCallbacks)
    callback({willUnload: false, from: null, to: target, complete: Promise.resolve(), cancel, ...navigation} as unknown as BeforeNavigate)
  return {cancelled: cancel.mock.calls.length > 0}
}
