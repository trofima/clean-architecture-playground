import {mount} from '@vue/test-utils'
import PrimeVue from 'primevue/config'
import {afterEach, assert, describe, it, vi} from 'vitest'
import {makeOrderListController} from './controller'
import type {OrderListViewModel, PresentedOrderListItem} from './presenter'
import OrderListView from './view.vue'
import {useEndReached} from '@/common/use-end-reached'

vi.mock('@/common/use-end-reached', () => ({useEndReached: vi.fn()}))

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
  refreshing: false,
  isFirstLoad: false,
  canLoadMore: false,
  isLoadingMore: false,
  error: undefined,
  list: [],
  ...overrides,
})

const mountView = (viewModel: OrderListViewModel) => {
  const orders = {
    render: vi.fn(),
    update: vi.fn(),
    removeOrder: vi.fn(),
    openOrder: vi.fn(),
  }
  const wrapper = mount(OrderListView, {
    props: {viewModel, controller: makeOrderListController(orders)},
    global: {plugins: [PrimeVue]},
  })
  return {wrapper, orders}
}

describe('OrderListView', () => {
  afterEach(() => vi.clearAllMocks())

  it('renders skeleton rows and busy refresh button on first load', () => {
    const {wrapper} = mountView(makeViewModel({loading: true, refreshing: true, isFirstLoad: true}))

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

  it('renders rows and forwards row actions and refresh', async () => {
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
      userInitial: '?',
      paymentStatus: 'unpaid',
      paymentTone: 'pending',
      fulfillmentStatus: 'pending',
      fulfillmentTone: 'pending',
      updating: true,
    })

    const {wrapper, orders} = mountView(makeViewModel({
      displayed: 2,
      total: 10,
      currentPage: 1,
      totalPages: 2,
      loading: true,
      isLoadingMore: true,
      list: [normal, updating],
    }))

    assert.include(wrapper.find('[role="status"]').text(), 'Loading more...')
    assert.notInclude(wrapper.find('header button').text(), 'Refreshing...')
    assert.isTrue(wrapper.find('[aria-label="Removing order"]').exists())
    assert.include(wrapper.text(), '?')

    const row = wrapper.get('tbody tr')
    await row.trigger('click')
    await row.trigger('keydown', {key: 'Enter'})
    assert.deepEqual(orders.openOrder.mock.calls, [['1'], ['1']])

    const remove = wrapper.get('[aria-label="Delete order"]')
    await remove.trigger('keydown', {key: 'Enter'})
    await remove.trigger('click')
    assert.deepEqual(orders.removeOrder.mock.calls, [['1']])
    assert.equal(orders.openOrder.mock.calls.length, 2)

    await wrapper.setProps({viewModel: makeViewModel({loading: false})})
    await wrapper.find('header button').trigger('click')
    assert.equal(orders.update.mock.calls.length, 1)
    wrapper.unmount()
  })

  it('disables row interactions while an order is updating', async () => {
    const {wrapper, orders} = mountView(makeViewModel({list: [makeItem({updating: true})]}))
    const row = wrapper.get('tbody tr')

    assert.equal(row.attributes('aria-busy'), 'true')
    assert.isUndefined(row.attributes('tabindex'))
    assert.isFalse(row.find('[aria-label="Delete order"]').exists())
    await row.trigger('click')
    await row.trigger('keydown', {key: 'Enter'})
    await row.trigger('keydown', {key: ' '})
    assert.isEmpty(orders.openOrder.mock.calls)

    await wrapper.setProps({viewModel: makeViewModel({list: [makeItem()]})})
    assert.equal(row.attributes('tabindex'), '0')
    await row.trigger('click')
    assert.deepEqual(orders.openOrder.mock.calls, [['1']])
    wrapper.unmount()
  })

  it('loads more when the end of the list is reached', () => {
    const {wrapper, orders} = mountView(makeViewModel())

    vi.mocked(useEndReached).mock.lastCall![1].load()

    assert.equal(orders.update.mock.calls.length, 1)
    wrapper.unmount()
  })

  it('lets the end of the list be reached, only while more can be loaded', async () => {
    const {wrapper} = mountView(makeViewModel({canLoadMore: true}))
    const {canLoad} = vi.mocked(useEndReached).mock.lastCall![1]
    assert.isTrue(canLoad())

    await wrapper.setProps({viewModel: makeViewModel({canLoadMore: false})})

    assert.isFalse(canLoad())
    wrapper.unmount()
  })
})
