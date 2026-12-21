import {MantineProvider} from '@mantine/core'
import {cleanup, fireEvent, render, screen} from '@testing-library/react'
import {afterEach, assert, describe, it, vi} from 'vitest'
import type {OrderListController} from './OrderListItem'
import type {OrderListViewModel, PresentedOrderListItem} from './presenter'
import {OrderListView} from './view'
import {useEndReached} from '@/common/use-end-reached'

vi.mock('@/common/use-end-reached', () => ({useEndReached: vi.fn()}))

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
  refreshing: false,
  isFirstLoad: false,
  canLoadMore: false,
  isLoadingMore: false,
  error: undefined,
  list: [],
  ...overrides,
})

const renderView = (viewModel: OrderListViewModel, controller = makeController()) => ({
  controller,
  ...render(
    <MantineProvider>
      <OrderListView viewModel={viewModel} controller={controller} />
    </MantineProvider>,
  ),
})

describe('OrderListView', () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it('renders skeleton rows and busy refresh button during first load', () => {
    const {container} = renderView(makeViewModel({loading: true, refreshing: true, isFirstLoad: true}))

    assert.equal(container.querySelectorAll('tbody tr[aria-hidden="true"]').length, 5)
    assert.isNotNull(container.querySelector('.mantine-Progress-root'))
    const refreshBtn = screen.getByRole('button', {name: 'Refreshing...'}) as HTMLButtonElement
    assert.isTrue(refreshBtn.disabled)
  })

  it('renders error alert with and without error code', () => {
    const {rerender} = renderView(makeViewModel({
      error: {message: 'Server down', code: 'unavailable'},
    }))

    assert.isNotNull(screen.getByText('Failed to load orders'))
    assert.isNotNull(screen.getByText('Server down (unavailable)'))

    rerender(
      <MantineProvider>
        <OrderListView
          viewModel={makeViewModel({error: {message: 'Plain error'}})}
          controller={makeController()}
        />
      </MantineProvider>,
    )
    assert.isNotNull(screen.getByText('Plain error'))
  })

  it('renders order items and handles click, keyboard, delete, updating, and refresh interactions', () => {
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
      updating: true,
    })

    const {controller, container} = renderView(makeViewModel({
      displayed: 2,
      total: 10,
      currentPage: 1,
      totalPages: 2,
      loading: true,
      isLoadingMore: true,
      list: [normal, updating],
    }))

    assert.isNotNull(screen.getByText('Loading more...'))
    assert.isTrue((screen.getByRole('button', {name: 'Refresh'}) as HTMLButtonElement).disabled)
    assert.isNotNull(screen.getByRole('progressbar', {name: 'Removing order'}))
    assert.include(container.textContent, '?')

    const rows = container.querySelectorAll('tbody tr')
    const firstRow = rows[0] as HTMLTableRowElement
    const secondRow = rows[1] as HTMLTableRowElement

    fireEvent.click(firstRow)
    fireEvent.keyDown(firstRow, {key: 'Enter'})
    fireEvent.keyDown(firstRow, {key: ' '})
    fireEvent.keyDown(firstRow, {key: 'a'})
    assert.deepEqual(vi.mocked(controller.open).mock.calls, [['1'], ['1'], ['1']])

    // Clicking Delete stops propagation and does not open the row
    fireEvent.click(screen.getByRole('button', {name: 'Delete order'}))
    assert.deepEqual(vi.mocked(controller.remove).mock.calls, [['1']])
    assert.equal(vi.mocked(controller.open).mock.calls.length, 3)

    // Updating row ignores click and keydown
    fireEvent.click(secondRow)
    fireEvent.keyDown(secondRow, {key: 'Enter'})
    assert.equal(vi.mocked(controller.open).mock.calls.length, 3)
  })

  it('calls controller.refresh when Refresh button is clicked', () => {
    const {controller} = renderView(makeViewModel({loading: false}))

    fireEvent.click(screen.getByRole('button', {name: 'Refresh'}))
    assert.equal(vi.mocked(controller.refresh).mock.calls.length, 1)
  })

  it('loads more when the end of the list is reached', () => {
    const {controller} = renderView(makeViewModel())

    vi.mocked(useEndReached).mock.lastCall![1].load()

    assert.equal(vi.mocked(controller.loadMore).mock.calls.length, 1)
  })

  it('lets the end of the list be reached, only while more can be loaded', () => {
    const {rerender, controller} = renderView(makeViewModel({canLoadMore: true}))
    assert.isTrue(vi.mocked(useEndReached).mock.lastCall![1].canLoad())

    rerender(
      <MantineProvider>
        <OrderListView viewModel={makeViewModel({canLoadMore: false})} controller={controller} />
      </MantineProvider>,
    )

    assert.isFalse(vi.mocked(useEndReached).mock.lastCall![1].canLoad())
  })
})
