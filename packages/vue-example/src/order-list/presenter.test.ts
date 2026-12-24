import {describe, expect, it} from 'vitest'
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

    expect(viewModel.isFirstLoad).toBe(true)
    expect(viewModel.isLoadingMore).toBe(false)
    expect(viewModel.list).toEqual([])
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

    expect(viewModel.displayed).toBe(2)
    expect(viewModel.currentPage).toBe(1)
    expect(viewModel.totalPages).toBe(3)
    expect(viewModel.list[0]).toEqual({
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
    expect(viewModel.list[1]).toEqual({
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
    expect(presentOrderList(makePresentation({orders: [first]})).list[0]).toBe(viewModel.list[0])
  })

  it('includes the error code only when the backend supplies one', () => {
    const message = 'Server down'
    expect(presentOrderList(makePresentation({error: {message}})).error).toBe(message)
    expect(presentOrderList(makePresentation({error: {message, code: 'offline'}})).error).toBe('Server down (offline)')
  })

  it('passes canLoadMore through and computes isLoadingMore, empty paging, and error', () => {
    expect(presentOrderList(makePresentation({canLoadMore: true})).canLoadMore).toBe(true)
    expect(presentOrderList(makePresentation({canLoadMore: false})).canLoadMore).toBe(false)

    expect(presentOrderList(makePresentation({loading: 'list'})).isLoadingMore).toBe(false)
    expect(presentOrderList(makePresentation({orders: [makeOrder()]})).isLoadingMore).toBe(false)
    expect(presentOrderList(makePresentation({loading: 'refresh', orders: [makeOrder()]})).isLoadingMore).toBe(false)
    expect(presentOrderList(makePresentation({loading: 'more', orders: [makeOrder()]})).isLoadingMore).toBe(true)

    const empty = presentOrderList(makePresentation())
    expect(empty.totalPages).toBe(0)
    expect(empty.error).toBeUndefined()
  })

  ;([
    {description: 'while the list loads', loading: 'list', refreshing: true},
    {description: 'while it refreshes', loading: 'refresh', refreshing: true},
    {description: 'not while more orders load', loading: 'more', refreshing: false},
    {description: 'not while nothing loads', loading: undefined, refreshing: false},
  ] as const).forEach(({description, loading, refreshing}) => {
    it(`shows refreshing ${description}`, () => {
      expect(presentOrderList(makePresentation({loading})).refreshing).toBe(refreshing)
    })
  })
})
