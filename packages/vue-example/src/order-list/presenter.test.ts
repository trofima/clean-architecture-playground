import {assert, describe, it} from 'vitest'
import type {OrderListItem, OrderListPresentation} from '@clean-architecture-playground/core'
import {presentOrderList} from './presenter'

const makePresentation = (overrides: Partial<OrderListPresentation> = {}): OrderListPresentation => ({
  orders: [],
  total: 0,
  page: 0,
  pageSize: 10,
  loading: false,
  hasMore: false,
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
  it('flags first load and presents formatted order items', () => {
    assert.isTrue(presentOrderList(makePresentation({loading: true, orders: []})).isFirstLoad)

    const order = makeOrder({
      id: '1',
      userName: 'alice',
      createdDate: '2023-11-12T08:12:01.010Z',
      sum: 1234.5,
      paymentStatus: 'paid',
      fulfillmentStatus: 'fulfilled',
    })
    const viewModel = presentOrderList(makePresentation({orders: [order], total: 25, page: 1, pageSize: 10}))

    assert.equal(viewModel.totalPages, 3)
    assert.equal(viewModel.list[0]?.sum, '$1,234.50')
    assert.equal(viewModel.list[0]?.userInitial, 'A')
    assert.equal(viewModel.list[0]?.paymentTone, 'success')
    assert.strictEqual(presentOrderList(makePresentation({orders: [order]})).list[0], viewModel.list[0])
  })

  it('computes canLoadMore and isLoadingMore', () => {
    assert.isTrue(presentOrderList(makePresentation({hasMore: true})).canLoadMore)
    assert.isFalse(presentOrderList(makePresentation({hasMore: true, loading: true})).canLoadMore)
    assert.isTrue(presentOrderList(makePresentation({loading: true, orders: [makeOrder()]})).isLoadingMore)
  })
})
