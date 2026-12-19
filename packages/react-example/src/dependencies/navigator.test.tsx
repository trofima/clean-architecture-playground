import {act, cleanup, render} from '@testing-library/react'
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import {afterEach, assert, describe, it} from 'vitest'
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
})
