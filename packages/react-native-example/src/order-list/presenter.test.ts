import {describe, expect, it} from 'vitest'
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
      totalPages: 3,
      loading: undefined,
      hasMore: true,
      canLoadMore: true,
      error: undefined,
    }

    const first = presentOrderList(base)
    const second = presentOrderList({...base, orders: [item]})

    expect(first.totalPages).toBe(3)
    expect(first.canLoadMore).toBe(true)
    expect(presentOrderList({...base, canLoadMore: false}).canLoadMore).toBe(false)
    expect(first.list[0]?.sum).toBe('$99.50')
    expect(first.list[0]?.paymentTone).toBe('success')
    expect(first.list[0]?.fulfillmentTone).toBe('pending')
    expect(first.list[0]).toBe(second.list[0])
    const missing = makeItem({userName: undefined, updating: true, createdDate: ''})
    expect(presentOrderList({...base, orders: [missing]}).list[0]).toMatchObject({
      userName: '', userInitial: '?', updating: true, createdDate: '',
    })
  })

  it('identifies first load vs loading more', () => {
    const firstLoad = presentOrderList({
      orders: [],
      total: 0,
      page: 0,
      pageSize: 10,
      totalPages: 0,
      loading: 'list',
      hasMore: false,
      canLoadMore: false,
      error: undefined,
    })
    expect(firstLoad.isFirstLoad).toBe(true)
    expect(firstLoad.isLoadingMore).toBe(false)

    const loadingMore = presentOrderList({
      orders: [makeItem()],
      total: 20,
      page: 1,
      pageSize: 10,
      totalPages: 2,
      loading: 'more',
      hasMore: true,
      canLoadMore: false,
      error: undefined,
    })
    expect(loadingMore.isFirstLoad).toBe(false)
    expect(loadingMore.isLoadingMore).toBe(true)
  })
})
