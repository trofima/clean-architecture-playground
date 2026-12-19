import {MantineProvider} from '@mantine/core'
import {act, cleanup, fireEvent, render, screen} from '@testing-library/react'
import {afterEach, assert, describe, it, vi} from 'vitest'
import type {OrderListPresentation, PresentationContainer} from '@clean-architecture-playground/core'
import {AppContext, type AppDependencies, type OrderManagementInstance} from '@/common/app-context'
import {ReactNotifier} from '@/dependencies/notifier'
import {OrderListPage} from './index'

const makeStubPresentation = (initial: OrderListPresentation): PresentationContainer<OrderListPresentation> => ({
  get: ((selector?: (p: OrderListPresentation) => unknown) => (selector ? selector(initial) : initial)) as PresentationContainer<OrderListPresentation>['get'],
  subscribe: () => () => {},
  unsubscribe: () => {},
})

describe('OrderListPage', () => {
  const originalIO = globalThis.IntersectionObserver

  afterEach(() => {
    cleanup()
    globalThis.IntersectionObserver = originalIO
  })

  it('sets document title and wires controller actions to orderList facade', () => {
    let ioCallback!: IntersectionObserverCallback
    globalThis.IntersectionObserver = class {
      constructor(cb: IntersectionObserverCallback) {
        ioCallback = cb
      }

      observe = vi.fn()
      disconnect = vi.fn()
      unobserve = vi.fn()
      takeRecords = vi.fn(() => [])
      root = null
      rootMargin = ''
      thresholds = []
    } as unknown as typeof IntersectionObserver

    const orderList = {
      presentation: makeStubPresentation({
        orders: [{
          id: '11',
          createdDate: '2024-01-01T00:00:00.000Z',
          userName: 'Alice',
          sum: 42,
          paymentStatus: 'paid',
          fulfillmentStatus: 'fulfilled',
          updating: false,
        }],
        total: 20,
        page: 1,
        pageSize: 10,
        loading: false,
        hasMore: true,
        error: undefined,
      }),
      renderOnce: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockResolvedValue(undefined),
      removeOrder: vi.fn().mockResolvedValue(undefined),
      openOrder: vi.fn().mockResolvedValue(undefined),
      dispose: vi.fn(),
    }

    const dependencies: AppDependencies = {
      orderManagement: {} as OrderManagementInstance,
      orderList,
      notifier: new ReactNotifier(vi.fn()),
    }

    const {container, unmount} = render(
      <MantineProvider>
        <AppContext.Provider value={dependencies}>
          <OrderListPage />
        </AppContext.Provider>
      </MantineProvider>,
    )

    assert.equal(document.title, 'Order List — React Example')
    assert.equal(orderList.renderOnce.mock.calls.length, 1)

    fireEvent.click(screen.getByRole('button', {name: 'Refresh'}))
    assert.deepEqual(orderList.update.mock.calls[0], [{refresh: true}])

    act(() => {
      ioCallback([{isIntersecting: true} as IntersectionObserverEntry], {} as IntersectionObserver)
    })
    assert.equal(orderList.update.mock.calls.length, 2)
    assert.deepEqual(orderList.update.mock.calls[1], [])

    fireEvent.click(container.querySelector('tbody tr') as HTMLTableRowElement)
    assert.deepEqual(orderList.openOrder.mock.calls, [['11']])

    fireEvent.click(screen.getByRole('button', {name: 'Delete order'}))
    assert.deepEqual(orderList.removeOrder.mock.calls, [['11']])

    unmount()
    assert.equal(orderList.dispose.mock.calls.length, 1)
  })
})
