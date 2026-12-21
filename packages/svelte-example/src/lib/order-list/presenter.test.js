import {assert, suite, test} from 'vitest'
import {presentOrderList} from './presenter.js'

suite('present order list', () => {
  test('present skeleton items when loading for the first time', () => {
    const viewModel = presentOrderList(makePresentation({loading: 'list', orders: []}))

    assert.isTrue(viewModel.isSkeleton)
    assert.deepEqual(viewModel.list, ['placeholder0', 'placeholder1', 'placeholder2'].map((id) => ({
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

    assert.isFalse(viewModel.isSkeleton)
    assert.deepInclude(viewModel.list.at(0), {
      id: '1', userName: 'A Name', paymentStatus: 'unpaid', fulfillmentStatus: 'pending', updating: false,
    })
    assert.deepInclude(viewModel.list.at(1), {
      id: '2', userName: 'Another Name', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled', updating: true,
    })
  })

  test('present no skeleton items when the list is updating', () => {
    const viewModel = presentOrderList(makePresentation({loading: 'refresh', orders: [makeOrder({userName: 'A Name'})]}))

    assert.isFalse(viewModel.isSkeleton)
    assert.equal(viewModel.list.at(0).userName, 'A Name')
  })

  test('present done statuses as success and the rest as pending', () => {
    const {list: [pending, done]} = presentOrderList(makePresentation({
      orders: [
        makeOrder({id: '1', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
        makeOrder({id: '2', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'}),
      ],
    }))

    assert.deepInclude(pending, {paymentTone: 'pending', fulfillmentTone: 'pending'})
    assert.deepInclude(done, {paymentTone: 'success', fulfillmentTone: 'success'})
  })

  test('present the refresh button as busy while loading', () => {
    assert.deepEqual(presentOrderList(makePresentation({loading: undefined})).refreshButton, {
      label: 'Refresh orders',
      disabled: false,
    })
    assert.deepEqual(presentOrderList(makePresentation({loading: 'refresh'})).refreshButton, {
      label: 'Refreshing...',
      disabled: true,
    })
  })

  test('present a loading error, with its code when there is one', () => {
    assert.deepEqual(presentOrderList(makePresentation({error: {message: 'Failed', code: 'unreachable'}})).error, {
      title: 'Failed to load orders',
      description: 'Failed (unreachable)',
    })
    assert.equal(presentOrderList(makePresentation({error: {message: 'Failed'}})).error.description, 'Failed')
    assert.isUndefined(presentOrderList(makePresentation()).error)
  })

  test('present paging: the current and total pages, the displayed and total orders', () => {
    const viewModel = presentOrderList(makePresentation({
      orders: [makeOrder({id: '1'}), makeOrder({id: '2'}), makeOrder({id: '3'})],
      total: 11,
      page: 1,
      pageSize: 5,
      totalPages: 3,
    }))

    assert.deepEqual(viewModel.paging, {currentPage: 1, totalPages: 3, displayed: 3, total: 11})
  })

  test('present no pages for an empty list', () => {
    assert.deepEqual(presentOrderList(makePresentation()).paging, {currentPage: 0, totalPages: 0, displayed: 0, total: 0})
  })

  test('present a missing user name as empty', () => {
    const {list: [{userName}]} = presentOrderList(makePresentation({orders: [makeOrder({userName: undefined})]}))

    assert.equal(userName, '')
  })

  test('format the created date', () => {
    const createdDateOf = (createdDate) =>
      presentOrderList(makePresentation({orders: [makeOrder({createdDate})]})).list.at(0).createdDate

    assert.equal(createdDateOf(''), '')
    assert.equal(createdDateOf('2023-11-12T08:12:01.010Z'), '2023-11-12, 08:12')
    assert.equal(createdDateOf('2024-12-24T17:57:03.444Z'), '2024-12-24, 17:57')
  })

  test('format the sum', () => {
    const sumOf = (sum) => presentOrderList(makePresentation({orders: [makeOrder({sum})]})).list.at(0).sum

    assert.equal(sumOf(0), '$0.00')
    assert.equal(sumOf(1.123), '$1.12')
    assert.equal(sumOf(1.125), '$1.13')
    assert.equal(sumOf(1234.5), '$1,234.50')
  })

  test('allow loading more, when core does', () => {
    assert.isTrue(presentOrderList(makePresentation({canLoadMore: true})).canLoadMore)
    assert.isFalse(presentOrderList(makePresentation({canLoadMore: false})).canLoadMore)
  })

  test('show loading more only while more orders load', () => {
    assert.isFalse(presentOrderList(makePresentation({loading: 'list'})).isLoadingMore)
    assert.isFalse(presentOrderList(makePresentation({orders: [makeOrder()]})).isLoadingMore)
    assert.isFalse(presentOrderList(makePresentation({loading: 'refresh', orders: [makeOrder()]})).isLoadingMore)
    assert.isTrue(presentOrderList(makePresentation({loading: 'more', orders: [makeOrder()]})).isLoadingMore)
  })

  ;[
    {description: 'while the list loads', loading: 'list', label: 'Refreshing...'},
    {description: 'while it refreshes', loading: 'refresh', label: 'Refreshing...'},
    {description: 'not while more orders load', loading: 'more', label: 'Refresh orders'},
  ].forEach(({description, loading, label}) => {
    test(`label the busy refresh button as refreshing ${description}`, () => {
      assert.deepEqual(presentOrderList(makePresentation({loading})).refreshButton, {label, disabled: true})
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
