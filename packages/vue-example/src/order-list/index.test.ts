import {mount} from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import {assert, describe, it, vi} from 'vitest'
import type {OrderListPresentation, PresentationContainer} from '@clean-architecture-playground/core'
import {APP_DEPENDENCIES, type AppDependencies, type OrderManagementInstance} from '@/common/app-dependencies'
import {useEndReached} from '@/common/use-end-reached'
import {VuePrompter} from '@/dependencies/prompter'
import OrderListPage from './index.vue'

vi.mock('@/common/use-end-reached', () => ({useEndReached: vi.fn()}))

const makeStubPresentation = (initial: OrderListPresentation): PresentationContainer<OrderListPresentation> => ({
  get: ((selector?: (p: OrderListPresentation) => unknown) => (selector ? selector(initial) : initial)) as PresentationContainer<OrderListPresentation>['get'],
  subscribe: () => () => {},
  unsubscribe: () => {},
})

describe('OrderListPage', () => {
  it('sets document title and wires controller actions to orderList facade', async () => {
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
        totalPages: 2,
        loading: undefined,
        hasMore: true,
        canLoadMore: true,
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
      prompter: new VuePrompter(),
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

    vi.mocked(useEndReached).mock.lastCall![1].load()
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
