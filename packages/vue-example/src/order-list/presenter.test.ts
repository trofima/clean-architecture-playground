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
  it('flags first load when loading with no orders', () => {
    const viewModel = presentOrderList(makePresentation({loading: 'list', orders: []}))

    assert.isTrue(viewModel.isFirstLoad)
    assert.isFalse(viewModel.isLoadingMore)
    assert.deepEqual(viewModel.list, [])
  })

  it('presents order items, dates, sums, initials, tones, and caches unchanged items', () => {
    const first = makeOrder({
      id: '1',
      userName: 'alice',
      createdDate: '2023-11-12T08:12:01.010Z',
      sum: 1234.5,
      paymentStatus: 'paid',
      fulfillmentStatus: 'fulfilled',
    })
    const second = makeOrder({
      id: '2',
      userName: undefined,
      createdDate: '',
      sum: 1.125,
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'pending',
      updating: true,
    })

    const viewModel = presentOrderList(makePresentation({
      orders: [first, second],
      total: 25,
      page: 1,
      pageSize: 10,
      totalPages: 3,
    }))

    assert.equal(viewModel.displayed, 2)
    assert.equal(viewModel.currentPage, 1)
    assert.equal(viewModel.totalPages, 3)
    assert.deepEqual(viewModel.list[0], {
      id: '1',
      userName: 'alice',
      userInitial: 'A',
      createdDate: '2023-11-12, 08:12',
      sum: '$1,234.50',
      paymentStatus: 'paid',
      paymentTone: 'success',
      fulfillmentStatus: 'fulfilled',
      fulfillmentTone: 'success',
      updating: false,
    })
    assert.deepEqual(viewModel.list[1], {
      id: '2',
      userName: '',
      userInitial: '?',
      createdDate: '',
      sum: '$1.13',
      paymentStatus: 'unpaid',
      paymentTone: 'pending',
      fulfillmentStatus: 'pending',
      fulfillmentTone: 'pending',
      updating: true,
    })
    assert.strictEqual(presentOrderList(makePresentation({orders: [first]})).list[0], viewModel.list[0])
  })

  it('passes canLoadMore through and computes isLoadingMore, empty paging, and error', () => {
    assert.isTrue(presentOrderList(makePresentation({canLoadMore: true})).canLoadMore)
    assert.isFalse(presentOrderList(makePresentation({canLoadMore: false})).canLoadMore)

    assert.isFalse(presentOrderList(makePresentation({loading: 'list'})).isLoadingMore)
    assert.isFalse(presentOrderList(makePresentation({orders: [makeOrder()]})).isLoadingMore)
    assert.isFalse(presentOrderList(makePresentation({loading: 'refresh', orders: [makeOrder()]})).isLoadingMore)
    assert.isTrue(presentOrderList(makePresentation({loading: 'more', orders: [makeOrder()]})).isLoadingMore)

    const empty = presentOrderList(makePresentation())
    assert.equal(empty.totalPages, 0)
    assert.isUndefined(empty.error)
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
