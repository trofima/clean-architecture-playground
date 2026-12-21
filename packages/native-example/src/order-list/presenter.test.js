import {assert} from 'chai'
import {presentOrderList} from './presenter.js'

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

suite('present order list', () => {
  test('render skeleton items when loading for the first time', () => {
    const viewModel = presentOrderList(makePresentation({loading: 'list', orders: []}))

    assert.equal(viewModel.isSkeleton, true)
    assert.deepEqual(viewModel.list, [{
      id: 'placeholder0',
      createdDate: '...',
      userName: '...',
      sum: '...',
      paymentStatus: '...',
      fulfillmentStatus: '...',
      updating: false,
    }, {
      id: 'placeholder1',
      createdDate: '...',
      userName: '...',
      sum: '...',
      paymentStatus: '...',
      fulfillmentStatus: '...',
      updating: false,
    }, {
      id: 'placeholder2',
      createdDate: '...',
      userName: '...',
      sum: '...',
      paymentStatus: '...',
      fulfillmentStatus: '...',
      updating: false,
    }])
  })

  test('render order items when list is loaded', () => {
    const viewModel = presentOrderList(makePresentation({
      orders: [
        makeOrder({id: '1', userName: 'A Name', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
        makeOrder({id: '2', userName: 'Another Name', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'}),
      ],
      total: 2,
    }))

    assert.equal(viewModel.isSkeleton, false)
    assert.deepInclude(viewModel.list.at(0), {
      id: '1', userName: 'A Name', paymentStatus: 'unpaid', fulfillmentStatus: 'pending',
    })
    assert.deepInclude(viewModel.list.at(1), {
      id: '2', userName: 'Another Name', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled',
    })
  })

  test('do not render skeleton items when list is updating', () => {
    const viewModel = presentOrderList(makePresentation({
      loading: 'refresh',
      orders: [makeOrder({userName: 'A Name', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'})],
    }))

    assert.equal(viewModel.isSkeleton, false)
    assert.deepInclude(viewModel.list.at(0), {
      userName: 'A Name', paymentStatus: 'unpaid', fulfillmentStatus: 'pending',
    })
  })

  test('present done statuses as success and pending ones as warning', () => {
    const {list: [pending, done]} = presentOrderList(makePresentation({
      orders: [
        makeOrder({id: '1', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
        makeOrder({id: '2', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'}),
      ],
    }))

    assert.deepInclude(pending, {paymentTone: 'warning', fulfillmentTone: 'warning'})
    assert.deepInclude(done, {paymentTone: 'success', fulfillmentTone: 'success'})
  })

  test('present refresh button as busy while loading', () => {
    assert.deepEqual(presentOrderList(makePresentation({loading: undefined})).refreshButton, {
      label: 'Refresh orders',
      disabled: false,
    })
    assert.deepEqual(presentOrderList(makePresentation({loading: 'refresh'})).refreshButton, {
      label: 'Refreshing...',
      disabled: true,
    })
  })

  test('present loading error with its code when there is one', () => {
    assert.deepEqual(presentOrderList(makePresentation({error: {message: 'Failed', code: 'network'}})).error, {
      title: 'Failed to load orders',
      description: 'Failed (network)',
    })
    assert.equal(presentOrderList(makePresentation({error: {message: 'Failed'}})).error.description, 'Failed')
    assert.isUndefined(presentOrderList(makePresentation()).error)
  })

  test('present paging: current and total pages, displayed and total orders', () => {
    const viewModel = presentOrderList(makePresentation({
      orders: [makeOrder({id: '1'}), makeOrder({id: '2'}), makeOrder({id: '3'})],
      total: 11,
      page: 1,
      pageSize: 5,
      totalPages: 3,
    }))

    assert.deepInclude(viewModel, {currentPage: 1, totalPages: 3, displayed: 3, total: 11})
  })

  test('present no pages for an empty list', () => {
    assert.deepInclude(presentOrderList(makePresentation()), {currentPage: 0, totalPages: 0, displayed: 0})
  })

  test('present empty string when user name is missing', () => {
    const {list: [{userName}]} = presentOrderList(makePresentation({
      orders: [makeOrder({userName: undefined})],
    }))

    assert.equal(userName, '')
  })

  test('format date', () => {
    const {list: [{createdDate: emptyCreatedDate}]} = presentOrderList(makePresentation({
      orders: [makeOrder({createdDate: ''})],
    }))
    assert.equal(emptyCreatedDate, '')

    const {list: [{createdDate}]} = presentOrderList(makePresentation({
      orders: [makeOrder({createdDate: '2023-11-12T08:12:01.010Z'})],
    }))
    assert.equal(createdDate, 'Nov 12, 2023, 8:12 AM')

    const {list: [{createdDate: anotherCreatedDate}]} = presentOrderList(makePresentation({
      orders: [makeOrder({createdDate: '2024-12-24T17:57:03.444Z'})],
    }))
    assert.equal(anotherCreatedDate, 'Dec 24, 2024, 5:57 PM')
  })

  test('format sum', () => {
    const {list: [{sum: zeroSum}]} = presentOrderList(makePresentation({
      orders: [makeOrder({sum: 0})],
    }))
    assert.equal(zeroSum, '$0.00')

    const {list: [{sum}]} = presentOrderList(makePresentation({
      orders: [makeOrder({sum: 1.123})],
    }))
    assert.equal(sum, '$1.12')

    const {list: [{sum: roundedSum}]} = presentOrderList(makePresentation({
      orders: [makeOrder({sum: 1.125})],
    }))
    assert.equal(roundedSum, '$1.13')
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
