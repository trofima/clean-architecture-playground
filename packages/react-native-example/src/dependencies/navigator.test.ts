import {describe, expect, it, vi} from 'vitest'
import {NavigatorError} from '@clean-architecture-playground/core'
import {ExpoNavigator, type ExpoRouterLike} from './navigator'

const makeRouter = (overrides: Partial<ExpoRouterLike> = {}): ExpoRouterLike => ({
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  canGoBack: vi.fn(() => true),
  ...overrides,
})

describe('ExpoNavigator', () => {
  it('pushes to /orders/[id] when opening an order', async () => {
    const router = makeRouter()
    const navigator = new ExpoNavigator(router)

    await navigator.openOrder('42')

    expect(router.push).toHaveBeenCalledWith({
      pathname: '/orders/[id]',
      params: {id: '42'},
    })
  })

  it('goes back when router can go back, otherwise replaces to root', async () => {
    const withHistory = makeRouter({canGoBack: vi.fn(() => true)})
    await new ExpoNavigator(withHistory).close()
    expect(withHistory.back).toHaveBeenCalledOnce()
    expect(withHistory.replace).not.toHaveBeenCalled()

    const directLink = makeRouter({canGoBack: vi.fn(() => false)})
    await new ExpoNavigator(directLink).close()
    expect(directLink.replace).toHaveBeenCalledWith('/')
  })

  it('reports a failed Back action to core as a navigation error', async () => {
    const cause = new Error('Back failed')
    const router = makeRouter({back: () => { throw cause }})
    const failure = new ExpoNavigator(router).close()
    await expect(failure).rejects.toBeInstanceOf(NavigatorError)
    await expect(failure).rejects.toMatchObject({cause})
  })

  it('wraps errors opening an order in NavigatorError', async () => {
    const failing = makeRouter({
      push: vi.fn(() => {
        throw new Error('boom')
      }),
    })
    const failure = new ExpoNavigator(failing).openOrder('1')
    await expect(failure).rejects.toBeInstanceOf(NavigatorError)
  })
})
