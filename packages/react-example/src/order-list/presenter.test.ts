import {assert, describe, it} from 'vitest'
import type {OrderListItem, OrderListPresentation} from '@clean-architecture-playground/core'
import {presentOrderList} from './presenter'

const makePresentation = (overrides: Partial<OrderListPresentation> = {}): OrderListPresentation => ({
  orders: [],
  total: 0,
  page: 0,
  pageSize: 10,
  totalPages: 0,
  loading: undefined,
  hasMore: false,
  canLoadMore: false,
  error: undefined,
  ...overrides,
})

const makeOrder = (overrides: Partial<OrderListItem> = {}): OrderListItem => ({
  id: '1',
  createdDate: '2024-01-01T00:00:00.000Z',
  userName: 'User Name',
  sum: 0,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  updating: false,
  ...overrides,
})

describe('presentOrderList', () => {
  it('keeps date-only values intact and formats zero as currency', () => {
    const orders = [makeOrder({createdDate: '2024-01-15', sum: 0})]
    const [item] = presentOrderList(makePresentation({orders})).list

    assert.equal(item?.createdDate, '2024-01-15')
    assert.equal(item?.sum, '$0.00')
  })

  it('flags first load when loading with no orders', () => {
    const viewModel = presentOrderList(makePresentation({loading: 'list', orders: []}))

    assert.equal(viewModel.isFirstLoad, true)
    assert.equal(viewModel.isLoadingMore, false)
    assert.deepEqual(viewModel.list, [])
  })

  it('presents order items, dates, sums, initials, and tones', () => {
    const first = makeOrder({
      id: '1',
      userName: 'alice',
      createdDate: '2023-11-12T08:12:01.010Z',
      sum: 1234.5,
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'pending',
    })
    const second = makeOrder({
      id: '2',
      userName: undefined,
      sum: 1.125,
      paymentStatus: 'paid',
      fulfillmentStatus: 'fulfilled',
    })

    const viewModel = presentOrderList(makePresentation({
      orders: [first, second],
      total: 25,
      page: 1,
      pageSize: 10,
      totalPages: 3,
    }))

    assert.equal(viewModel.isFirstLoad, false)
    assert.equal(viewModel.displayed, 2)
    assert.equal(viewModel.currentPage, 1)
    assert.equal(viewModel.totalPages, 3)
    assert.deepEqual(viewModel.list[0], {
      id: '1',
      userName: 'alice',
      userInitial: 'A',
      createdDate: '2023-11-12, 08:12',
      sum: '$1,234.50',
      paymentStatus: 'unpaid',
      paymentTone: 'pending',
      fulfillmentStatus: 'pending',
      fulfillmentTone: 'pending',
      updating: false,
    })
    assert.deepEqual(viewModel.list[1], {
      id: '2',
      userName: '',
      userInitial: '',
      createdDate: '2024-01-01, 00:00',
      sum: '$1.13',
      paymentStatus: 'paid',
      paymentTone: 'success',
      fulfillmentStatus: 'fulfilled',
      fulfillmentTone: 'success',
      updating: false,
    })

    // Unchanged order items keep object identity across re-presentations
    const secondPass = presentOrderList(makePresentation({orders: [first], total: 1}))
    assert.strictEqual(secondPass.list[0], viewModel.list[0])
  })

  it('passes canLoadMore through and computes isLoadingMore accurately', () => {
    assert.isTrue(presentOrderList(makePresentation({canLoadMore: true})).canLoadMore)
    assert.isFalse(presentOrderList(makePresentation({canLoadMore: false})).canLoadMore)

    assert.isFalse(presentOrderList(makePresentation({loading: 'list'})).isLoadingMore)
    assert.isFalse(presentOrderList(makePresentation({orders: [makeOrder()]})).isLoadingMore)
    assert.isFalse(presentOrderList(makePresentation({loading: 'refresh', orders: [makeOrder()]})).isLoadingMore)
    assert.isTrue(presentOrderList(makePresentation({loading: 'more', orders: [makeOrder()]})).isLoadingMore)
  })

  it('presents empty list paging, loading error, and updating status', () => {
    const empty = presentOrderList(makePresentation())
    assert.equal(empty.displayed, 0)
    assert.equal(empty.currentPage, 0)
    assert.equal(empty.totalPages, 0)
    assert.isUndefined(empty.error)

    const failed = presentOrderList(makePresentation({error: {message: 'Failed', code: 'network'}}))
    assert.deepEqual(failed.error, {message: 'Failed', code: 'network'})

    const updating = presentOrderList(makePresentation({
      loading: 'refresh',
      orders: [makeOrder({createdDate: '', updating: true})],
    }))
    assert.equal(updating.isFirstLoad, false)
    assert.equal(updating.list[0]?.createdDate, '')
    assert.equal(updating.list[0]?.updating, true)
  })

  ;([
    {description: 'while the list loads', loading: 'list', refreshing: true},
    {description: 'while it refreshes', loading: 'refresh', refreshing: true},
    {description: 'not while more orders load', loading: 'more', refreshing: false},
    {description: 'not while nothing loads', loading: undefined, refreshing: false},
  ] as const).forEach(({description, loading, refreshing}) => {
    it(`shows refreshing ${description}`, () => {
      assert.equal(presentOrderList(makePresentation({loading})).refreshing, refreshing)
    })
  })
})
