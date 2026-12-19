import {mount} from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import {afterEach, assert, describe, it, vi} from 'vitest'
import type {OrderListPresentation, PresentationContainer} from '@clean-architecture-playground/core'
import {APP_DEPENDENCIES, type AppDependencies, type OrderManagementInstance} from '@/common/app-dependencies'
import {VueNotifier} from '@/dependencies/notifier'
import OrderListPage from './index.vue'

const makeStubPresentation = (initial: OrderListPresentation): PresentationContainer<OrderListPresentation> => ({
  get: ((selector?: (p: OrderListPresentation) => unknown) => (selector ? selector(initial) : initial)) as PresentationContainer<OrderListPresentation>['get'],
  subscribe: () => () => {},
  unsubscribe: () => {},
})

describe('OrderListPage', () => {
  const originalIO = globalThis.IntersectionObserver

  afterEach(() => {
    globalThis.IntersectionObserver = originalIO
  })

  it('sets document title and wires controller actions to orderList facade', async () => {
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
      notifier: new VueNotifier(vi.fn()),
    }

    const wrapper = mount(OrderListPage, {
      global: {
        plugins: [PrimeVue],
        provide: {[APP_DEPENDENCIES as symbol]: dependencies},
      },
    })

    assert.equal(document.title, 'Order List — Vue Example')
    assert.equal(orderList.renderOnce.mock.calls.length, 1)

    await wrapper.find('header button').trigger('click')
    assert.deepEqual(orderList.update.mock.calls[0], [{refresh: true}])

    ioCallback([{isIntersecting: true} as IntersectionObserverEntry], {} as IntersectionObserver)
    assert.equal(orderList.update.mock.calls.length, 2)
    assert.deepEqual(orderList.update.mock.calls[1], [])

    await wrapper.find('tbody tr').trigger('click')
    assert.deepEqual(orderList.openOrder.mock.calls, [['11']])

    await wrapper.find('[aria-label="Delete order"]').trigger('click')
    assert.deepEqual(orderList.removeOrder.mock.calls, [['11']])

    wrapper.unmount()
    assert.equal(orderList.dispose.mock.calls.length, 1)
  })
})
