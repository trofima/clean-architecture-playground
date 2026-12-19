import {act, cleanup, render} from '@testing-library/react'
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import {afterEach, assert, describe, it, vi} from 'vitest'
import {ReactNavigator} from './navigator'

const makeTestRouter = async (initialUrl = '/') => {
  const rootRoute = createRootRoute({component: Outlet})
  const listRoute = createRoute({getParentRoute: () => rootRoute, path: '/', component: () => null})
  const orderRoute = createRoute({getParentRoute: () => rootRoute, path: '/orders/$id', component: () => null})
  const router = createRouter({
    routeTree: rootRoute.addChildren([listRoute, orderRoute]),
    history: createMemoryHistory({initialEntries: [initialUrl]}),
  })
  render(<RouterProvider router={router} />)
  await act(async () => {
    await router.load()
  })
  return router
}

describe('ReactNavigator', () => {
  afterEach(() => cleanup())

  it('opens an order and goes back when opened from inside the app', async () => {
    const router = await makeTestRouter('/')
    const navigator = new ReactNavigator(() => router)

    await act(async () => {
      await navigator.openOrder('5')
    })
    assert.equal(router.state.location.pathname, '/orders/5')

    await act(async () => {
      await navigator.close()
    })
    assert.equal(router.state.location.pathname, '/')
  })

  it('navigates to root replacing history when closing a directly opened order', async () => {
    const router = await makeTestRouter('/orders/5')
    const navigator = new ReactNavigator(() => router)

    await act(async () => {
      await navigator.close()
    })
    assert.equal(router.state.location.pathname, '/')
  })

  it('resolves cleanly when back navigation is cancelled by a leave blocker', async () => {
    const router = await makeTestRouter('/')
    const navigator = new ReactNavigator(() => router)

    await act(async () => {
      await navigator.openOrder('5')
    })
    assert.equal(router.state.location.pathname, '/orders/5')

    // Simulate a history blocker cancelling back() so neither onResolved nor onLoad fires
    vi.spyOn(router.history, 'back').mockImplementation(() => {})

    await act(async () => {
      await navigator.close()
    })
    assert.equal(router.state.location.pathname, '/orders/5')
  })

  it('rejects when history.back throws synchronously', async () => {
    const router = await makeTestRouter('/')
    const navigator = new ReactNavigator(() => router)

    await act(async () => {
      await navigator.openOrder('5')
    })

    const boom = new Error('History failed')
    vi.spyOn(router.history, 'back').mockImplementation(() => {
      throw boom
    })

    const caught = await navigator.close().catch((error: unknown) => error)
    assert.strictEqual(caught, boom)
  })

  it('settles once when onLoad fires in idle state during back navigation', async () => {
    const subscribers: Record<string, Array<() => void>> = {}
    const fakeRouter = {
      state: {
        status: 'idle',
        isLoading: false,
        location: {state: {inApp: true}},
      },
      subscribe: (event: string, cb: () => void) => {
        ;(subscribers[event] ??= []).push(cb)
        return () => {}
      },
      history: {
        back: () => {
          subscribers.onLoad?.forEach((cb) => cb())
          subscribers.onResolved?.forEach((cb) => cb())
        },
      },
    }

    const navigator = new ReactNavigator(() => fakeRouter as never)
    await navigator.close()
  })
})
