import {nextTick} from 'vue'
import {mount} from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import {afterEach, assert, describe, it, vi} from 'vitest'
import type {OrderListController, OrderListViewModel, PresentedOrderListItem} from './presenter'
import OrderListView from './view.vue'

const makeController = (): OrderListController => ({
  initialize: vi.fn().mockResolvedValue(undefined),
  refresh: vi.fn().mockResolvedValue(undefined),
  loadMore: vi.fn().mockResolvedValue(undefined),
  remove: vi.fn().mockResolvedValue(undefined),
  open: vi.fn().mockResolvedValue(undefined),
})

const makeItem = (overrides: Partial<PresentedOrderListItem> = {}): PresentedOrderListItem => ({
  id: '1',
  userName: 'Alice',
  userInitial: 'A',
  createdDate: '2024-01-01, 00:00',
  sum: '$10.00',
  paymentStatus: 'unpaid',
  paymentTone: 'pending',
  fulfillmentStatus: 'pending',
  fulfillmentTone: 'pending',
  updating: false,
  ...overrides,
})

const makeViewModel = (overrides: Partial<OrderListViewModel> = {}): OrderListViewModel => ({
  displayed: 0,
  total: 0,
  currentPage: 0,
  totalPages: 0,
  loading: false,
  isFirstLoad: false,
  canLoadMore: false,
  isLoadingMore: false,
  error: undefined,
  list: [],
  ...overrides,
})

const mountView = (viewModel: OrderListViewModel, controller = makeController()) => ({
  controller,
  wrapper: mount(OrderListView, {
    props: {viewModel, controller},
    global: {plugins: [PrimeVue]},
  }),
})

describe('OrderListView', () => {
  const originalIO = globalThis.IntersectionObserver

  afterEach(() => {
    globalThis.IntersectionObserver = originalIO
  })

  it('renders skeleton rows and busy refresh button on first load', () => {
    const {wrapper} = mountView(makeViewModel({loading: true, isFirstLoad: true}))

    assert.equal(wrapper.findAll('tbody tr[aria-hidden="true"]').length, 5)
    assert.isTrue(wrapper.find('[role="progressbar"]').exists())
    const refreshBtn = wrapper.find('header button')
    assert.include(refreshBtn.text(), 'Refreshing...')
    assert.isDefined(refreshBtn.attributes('disabled'))
    wrapper.unmount()
  })

  it('renders error alert with and without code', async () => {
    const {wrapper} = mountView(makeViewModel({
      error: {message: 'Server down', code: 'unavailable'},
    }))

    assert.include(wrapper.text(), 'Failed to load orders')
    assert.include(wrapper.text(), 'Server down (unavailable)')

    await wrapper.setProps({viewModel: makeViewModel({error: {message: 'Plain error'}})})
    assert.include(wrapper.text(), 'Plain error')
    wrapper.unmount()
  })

  it('renders rows and handles click, Enter/Space/other keys, delete stopPropagation, updating state, and refresh', async () => {
    const normal = makeItem({
      id: '1',
      userName: 'Alice',
      userInitial: 'A',
      paymentStatus: 'paid',
      paymentTone: 'success',
      fulfillmentStatus: 'fulfilled',
      fulfillmentTone: 'success',
    })
    const updating = makeItem({
      id: '2',
      userName: '',
      userInitial: '',
      paymentStatus: 'unpaid',
      paymentTone: 'pending',
      fulfillmentStatus: 'pending',
      fulfillmentTone: 'pending',
      updating: true,
    })

    const {wrapper, controller} = mountView(makeViewModel({
      displayed: 2,
      total: 10,
      currentPage: 1,
      totalPages: 2,
      loading: true,
      isLoadingMore: true,
      list: [normal, updating],
    }))

    assert.include(wrapper.find('[role="status"]').text(), 'Loading more...')
    assert.isTrue(wrapper.find('[aria-label="Removing order"]').exists())
    assert.include(wrapper.text(), '?')

    const rows = wrapper.findAll('tbody tr')
    await rows[0]!.trigger('click')
    await rows[0]!.trigger('keydown', {key: 'Enter'})
    await rows[0]!.trigger('keydown', {key: ' '})
    await rows[0]!.trigger('keydown', {key: 'a'})
    assert.deepEqual(vi.mocked(controller.open).mock.calls, [['1'], ['1'], ['1']])

    await wrapper.find('[aria-label="Delete order"]').trigger('click')
    assert.deepEqual(vi.mocked(controller.remove).mock.calls, [['1']])
    assert.equal(vi.mocked(controller.open).mock.calls.length, 3)

    // Updating row ignores click and keydown
    await rows[1]!.trigger('click')
    await rows[1]!.trigger('keydown', {key: 'Enter'})
    assert.equal(vi.mocked(controller.open).mock.calls.length, 3)

    await wrapper.setProps({viewModel: makeViewModel({loading: false})})
    await wrapper.find('header button').trigger('click')
    assert.equal(vi.mocked(controller.refresh).mock.calls.length, 1)
    wrapper.unmount()
  })

  it('observes sentinel with IntersectionObserver and triggers loadMore on intersection', async () => {
    let callback!: IntersectionObserverCallback
    const observe = vi.fn()
    const disconnect = vi.fn()

    globalThis.IntersectionObserver = class {
      constructor(cb: IntersectionObserverCallback) {
        callback = cb
      }

      observe = observe
      disconnect = disconnect
      unobserve = vi.fn()
      takeRecords = vi.fn(() => [])
      root = null
      rootMargin = ''
      thresholds = []
    } as unknown as typeof IntersectionObserver

    const {wrapper, controller} = mountView(makeViewModel({canLoadMore: true}))
    await nextTick()
    assert.equal(observe.mock.calls.length, 1)

    callback([{isIntersecting: false} as IntersectionObserverEntry], {} as IntersectionObserver)
    assert.equal(vi.mocked(controller.loadMore).mock.calls.length, 0)

    callback([{isIntersecting: true} as IntersectionObserverEntry], {} as IntersectionObserver)
    assert.equal(vi.mocked(controller.loadMore).mock.calls.length, 1)
    assert.equal(disconnect.mock.calls.length, 1)

    wrapper.unmount()
    assert.isAtLeast(disconnect.mock.calls.length, 2)
  })
})
