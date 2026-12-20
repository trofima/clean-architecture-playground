import {MantineProvider} from '@mantine/core'
import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react'
import {afterEach, assert, describe, it, vi} from 'vitest'
import type {OrderPresentation, PresentationContainer} from '@clean-architecture-playground/core'
import {AppContext, type AppDependencies, type OrderManagementInstance} from '@/common/app-context'
import {ReactPrompter} from '@/dependencies/prompter'
import {OrderPage} from './index'

const makeStubPresentation = (initial: OrderPresentation) => {
  let value = initial
  const subscribers = new Set<(p: OrderPresentation, prev: OrderPresentation) => void>()
  const container: PresentationContainer<OrderPresentation> = {
    get: ((selector?: (p: OrderPresentation) => unknown) => (selector ? selector(value) : value)) as PresentationContainer<OrderPresentation>['get'],
    subscribe: (subscriber) => {
      subscribers.add(subscriber)
      return () => {
        subscribers.delete(subscriber)
      }
    },
    unsubscribe: (subscriber) => {
      subscribers.delete(subscriber)
    },
  }
  return {
    container,
    emit: (next: OrderPresentation) => {
      const prev = value
      value = next
      subscribers.forEach((s) => s(value, prev))
    },
  }
}

describe('OrderPage', () => {
  afterEach(() => cleanup())

  it('sets document title, wires facade use cases, guards leaving, and disposes on unmount', async () => {
    const stub = makeStubPresentation({
      status: 'editing',
      order: {
        id: '7',
        createdDate: '2024-01-01T00:00:00.000Z',
        updatedDate: '2024-01-01T00:00:00.000Z',
        user: {id: 'u1', name: 'Alice', billingAddress: 'Billing'},
        sum: 50,
        paymentStatus: 'unpaid',
        fulfillmentStatus: 'pending',
        shippingAddress: 'Old Address',
      },
      canSave: true,
      closeNeedsConfirmation: true,
      fieldErrors: {},
    })

    let allowClose = false
    const fakeOrder = {
      presentation: stub.container,
      render: vi.fn().mockResolvedValue(undefined),
      changeField: vi.fn(),
      save: vi.fn().mockResolvedValue(undefined),
      close: vi.fn().mockResolvedValue(undefined),
      confirmClose: vi.fn(async () => allowClose),
      dispose: vi.fn(),
    }

    const dependencies: AppDependencies = {
      orderManagement: {
        makeOrder: vi.fn(() => fakeOrder),
        makeOrderList: vi.fn(),
      } as unknown as OrderManagementInstance,
      orderList: {} as AppDependencies['orderList'],
      prompter: new ReactPrompter(),
    }

    const rootRoute = createRootRoute({component: Outlet})
    const listRoute = createRoute({getParentRoute: () => rootRoute, path: '/', component: () => <div>List</div>})
    const orderRoute = createRoute({getParentRoute: () => rootRoute, path: '/orders/$id', component: OrderPage})
    const router = createRouter({
      routeTree: rootRoute.addChildren([listRoute, orderRoute]),
      history: createMemoryHistory({initialEntries: ['/orders/7']}),
    })

    const {container, unmount} = render(
      <MantineProvider>
        <AppContext.Provider value={dependencies}>
          <RouterProvider router={router} />
        </AppContext.Provider>
      </MantineProvider>,
    )

    await act(async () => {
      await router.load()
    })

    assert.equal(document.title, 'Order #7 — React Example')
    assert.deepEqual(fakeOrder.render.mock.calls, [['7']])

    const shippingInput = container.querySelector('#shipping-address') as HTMLInputElement
    fireEvent.change(shippingInput, {target: {value: 'Updated Address'}})
    assert.deepEqual(fakeOrder.changeField.mock.calls, [['shippingAddress', 'Updated Address']])

    fireEvent.click(screen.getByRole('button', {name: 'Back'}))
    assert.equal(fakeOrder.close.mock.calls.length, 1)

    fireEvent.submit(container.querySelector('form') as HTMLFormElement)
    assert.equal(fakeOrder.save.mock.calls.length, 1)

    // Blocked leave calls confirmClose and stays on /orders/7
    await act(async () => {
      router.history.push('/')
      await new Promise((resolve) => setTimeout(resolve, 20))
    })
    assert.equal(fakeOrder.confirmClose.mock.calls.length, 1)
    assert.equal(router.state.location.pathname, '/orders/7')

    // Allowed leave navigates to / and disposes the order facade
    allowClose = true
    await act(async () => {
      await router.navigate({to: '/'})
    })
    assert.equal(fakeOrder.confirmClose.mock.calls.length, 2)
    assert.equal(router.state.location.pathname, '/')
    assert.equal(fakeOrder.dispose.mock.calls.length, 1)

    unmount()
  })
})
