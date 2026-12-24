import {expect, suite, test} from 'vitest'
import {presentOrderList} from './presenter.js'

suite('present order list', () => {
  test('present skeleton items when loading for the first time', () => {
    const viewModel = presentOrderList(makePresentation({loading: 'list', orders: []}))

    expect(viewModel.isSkeleton).toBe(true)
    expect(viewModel.list).toEqual(['placeholder0', 'placeholder1', 'placeholder2'].map((id) => ({
      id,
      createdDate: '...',
      userName: '...',
      sum: '...',
      paymentStatus: '...',
      fulfillmentStatus: '...',
      updating: false,
    })))
  })

  test('present order items when the list is loaded', () => {
    const viewModel = presentOrderList(makePresentation({
      orders: [
        makeOrder({id: '1', userName: 'A Name', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
        makeOrder({id: '2', userName: 'Another Name', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled', updating: true}),
      ],
      total: 2,
    }))

    expect(viewModel.isSkeleton).toBe(false)
    expect(viewModel.list.at(0)).toMatchObject({
      id: '1', userName: 'A Name', paymentStatus: 'unpaid', fulfillmentStatus: 'pending', updating: false,
    })
    expect(viewModel.list.at(1)).toMatchObject({
      id: '2', userName: 'Another Name', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled', updating: true,
    })
  })

  test('present no skeleton items when the list is updating', () => {
    const viewModel = presentOrderList(makePresentation({loading: 'refresh', orders: [makeOrder({userName: 'A Name'})]}))

    expect(viewModel.isSkeleton).toBe(false)
    expect(viewModel.list.at(0).userName).toBe('A Name')
  })

  test('present done statuses as success and the rest as pending', () => {
    const {list: [pending, done]} = presentOrderList(makePresentation({
      orders: [
        makeOrder({id: '1', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
        makeOrder({id: '2', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'}),
      ],
    }))

    expect(pending).toMatchObject({paymentTone: 'pending', fulfillmentTone: 'pending'})
    expect(done).toMatchObject({paymentTone: 'success', fulfillmentTone: 'success'})
  })

  test('present the refresh button as busy while loading', () => {
    expect(presentOrderList(makePresentation({loading: undefined})).refreshButton).toEqual({
      label: 'Refresh orders',
      disabled: false,
    })
    expect(presentOrderList(makePresentation({loading: 'refresh'})).refreshButton).toEqual({
      label: 'Refreshing...',
      disabled: true,
    })
  })

  test('present a loading error, with its code when there is one', () => {
    expect(presentOrderList(makePresentation({error: {message: 'Failed', code: 'unreachable'}})).error).toEqual({
      title: 'Failed to load orders',
      description: 'Failed (unreachable)',
    })
    expect(presentOrderList(makePresentation({error: {message: 'Failed'}})).error.description).toBe('Failed')
    expect(presentOrderList(makePresentation()).error).toBeUndefined()
  })

  test('present paging: the current and total pages, the displayed and total orders', () => {
    const viewModel = presentOrderList(makePresentation({
      orders: [makeOrder({id: '1'}), makeOrder({id: '2'}), makeOrder({id: '3'})],
      total: 11,
      page: 1,
      pageSize: 5,
      totalPages: 3,
    }))

    expect(viewModel.paging).toEqual({currentPage: 1, totalPages: 3, displayed: 3, total: 11})
  })

  test('present no pages for an empty list', () => {
    expect(presentOrderList(makePresentation()).paging).toEqual({currentPage: 0, totalPages: 0, displayed: 0, total: 0})
  })

  test('present a missing user name as empty', () => {
    const {list: [{userName}]} = presentOrderList(makePresentation({orders: [makeOrder({userName: undefined})]}))

    expect(userName).toBe('')
  })

  test('format the created date', () => {
    const createdDateOf = (createdDate) =>
      presentOrderList(makePresentation({orders: [makeOrder({createdDate})]})).list.at(0).createdDate

    expect(createdDateOf('')).toBe('')
    expect(createdDateOf('2023-11-12T08:12:01.010Z')).toBe('2023-11-12, 08:12')
    expect(createdDateOf('2024-12-24T17:57:03.444Z')).toBe('2024-12-24, 17:57')
  })

  test('format the sum', () => {
    const sumOf = (sum) => presentOrderList(makePresentation({orders: [makeOrder({sum})]})).list.at(0).sum

    expect(sumOf(0)).toBe('$0.00')
    expect(sumOf(1.123)).toBe('$1.12')
    expect(sumOf(1.125)).toBe('$1.13')
    expect(sumOf(1234.5)).toBe('$1,234.50')
  })

  test('allow loading more, when core does', () => {
    expect(presentOrderList(makePresentation({canLoadMore: true})).canLoadMore).toBe(true)
    expect(presentOrderList(makePresentation({canLoadMore: false})).canLoadMore).toBe(false)
  })

  test('show loading more only while more orders load', () => {
    expect(presentOrderList(makePresentation({loading: 'list'})).isLoadingMore).toBe(false)
    expect(presentOrderList(makePresentation({orders: [makeOrder()]})).isLoadingMore).toBe(false)
    expect(presentOrderList(makePresentation({loading: 'refresh', orders: [makeOrder()]})).isLoadingMore).toBe(false)
    expect(presentOrderList(makePresentation({loading: 'more', orders: [makeOrder()]})).isLoadingMore).toBe(true)
  })

  ;[
    {description: 'while the list loads', loading: 'list', label: 'Refreshing...'},
    {description: 'while it refreshes', loading: 'refresh', label: 'Refreshing...'},
    {description: 'not while more orders load', loading: 'more', label: 'Refresh orders'},
  ].forEach(({description, loading, label}) => {
    test(`label the busy refresh button as refreshing ${description}`, () => {
      expect(presentOrderList(makePresentation({loading})).refreshButton).toEqual({label, disabled: true})
    })
  })
})

const makePresentation = (overrides = {}) => ({
  orders: [],
  total: 0,
  page: 0,
  pageSize: 5,
  totalPages: 0,
  loading: undefined,
  hasMore: false,
  canLoadMore: false,
  error: undefined,
  ...overrides,
})

const makeOrder = (overrides = {}) => ({
  id: '1',
  createdDate: '2024-01-01T00:00:00.000Z',
  userName: 'User Name',
  sum: 0,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  updating: false,
  ...overrides,
})
