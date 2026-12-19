import {assert, describe, it, vi} from 'vitest'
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
    const navigator = new ExpoNavigator(() => router)

    await navigator.openOrder('42')

    assert.deepEqual((router.push as ReturnType<typeof vi.fn>).mock.calls[0]?.[0], {
      pathname: '/orders/[id]',
      params: {id: '42'},
    })
  })

  it('goes back when router can go back, otherwise replaces to root', async () => {
    const withHistory = makeRouter({canGoBack: vi.fn(() => true)})
    await new ExpoNavigator(() => withHistory).close()
    assert.equal((withHistory.back as ReturnType<typeof vi.fn>).mock.calls.length, 1)
    assert.equal((withHistory.replace as ReturnType<typeof vi.fn>).mock.calls.length, 0)

    const directLink = makeRouter({canGoBack: vi.fn(() => false)})
    await new ExpoNavigator(() => directLink).close()
    assert.equal((directLink.replace as ReturnType<typeof vi.fn>).mock.calls[0]?.[0], '/')
  })

  it('wraps router errors in NavigatorError', async () => {
    const failing = makeRouter({
      push: vi.fn(() => {
        throw new Error('boom')
      }),
    })
    try {
      await new ExpoNavigator(() => failing).openOrder('1')
      assert.fail('Expected openOrder to reject')
    } catch (error) {
      assert.instanceOf(error, NavigatorError)
    }
  })
})
