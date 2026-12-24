import {act, render, waitFor} from '@testing-library/react'
import {createMemoryHistory, createRootRoute, createRoute, createRouter, RouterProvider} from '@tanstack/react-router'
import {expect, it, vi} from 'vitest'
import {makeOrderController} from './controller'
import {useOrderBlocker} from './use-order-blocker'

it('blocks leaving an order until its facade confirms and releases the blocker on unmount', async () => {
  const confirmClose = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true)
  const controller = makeOrderController({render: vi.fn(), changeField: vi.fn(), save: vi.fn(), close: vi.fn(), confirmClose}, '7')
  const GuardedOrder = () => {
    useOrderBlocker(controller)
    return null
  }
  const root = createRootRoute()
  const order = createRoute({getParentRoute: () => root, path: '/orders/$id', component: GuardedOrder})
  const list = createRoute({getParentRoute: () => root, path: '/', component: () => null})
  const router = createRouter({
    routeTree: root.addChildren([list, order]),
    history: createMemoryHistory({initialEntries: ['/orders/7']}),
  })
  render(<RouterProvider router={router} />)
  await act(() => router.load())

  act(() => { void router.navigate({to: '/'}) })
  await waitFor(() => expect(confirmClose).toHaveBeenCalledOnce())
  expect(router.state.location.pathname).toBe('/orders/7')
  await act(() => router.navigate({to: '/'}))
  await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  await act(() => router.navigate({to: '/orders/$id', params: {id: '8'}}))
  expect(confirmClose).toHaveBeenCalledTimes(2)
})
