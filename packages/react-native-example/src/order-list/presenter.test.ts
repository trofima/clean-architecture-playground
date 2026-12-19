import {assert, describe, it} from 'vitest'
import type {OrderListItem, OrderListPresentation} from '@clean-architecture-playground/core'
import {presentOrderList} from './presenter'

const makeItem = (overrides: Partial<OrderListItem> = {}): OrderListItem => ({
  id: '1',
  createdDate: '2024-01-01T10:00:00.000Z',
  userName: 'Alice',
  sum: 99.5,
  paymentStatus: 'paid',
  fulfillmentStatus: 'pending',
  updating: false,
  ...overrides,
})

describe('presentOrderList', () => {
  it('computes pagination, tones, and preserves identity for unchanged order items', () => {
    const item = makeItem()
    const base: OrderListPresentation = {
      orders: [item],
      total: 25,
      page: 1,
      pageSize: 10,
      loading: false,
      hasMore: true,
      error: undefined,
    }

    const first = presentOrderList(base)
    const second = presentOrderList({...base, orders: [item]})

    assert.equal(first.totalPages, 3)
    assert.isTrue(first.canLoadMore)
    assert.equal(first.list[0]?.sum, '$99.50')
    assert.equal(first.list[0]?.paymentTone, 'success')
    assert.equal(first.list[0]?.fulfillmentTone, 'pending')
    assert.strictEqual(first.list[0], second.list[0])
  })

  it('identifies first load vs loading more', () => {
    const firstLoad = presentOrderList({
      orders: [],
      total: 0,
      page: 0,
      pageSize: 10,
      loading: true,
      hasMore: false,
      error: undefined,
    })
    assert.isTrue(firstLoad.isFirstLoad)
    assert.isFalse(firstLoad.isLoadingMore)

    const loadingMore = presentOrderList({
      orders: [makeItem()],
      total: 20,
      page: 1,
      pageSize: 10,
      loading: true,
      hasMore: true,
      error: undefined,
    })
    assert.isFalse(loadingMore.isFirstLoad)
    assert.isTrue(loadingMore.isLoadingMore)
  })
})
