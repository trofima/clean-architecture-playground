import {assert} from 'chai'
import {presentOrderList} from './presenter.js'

const makePresentation = (overrides = {}) => ({
  orders: [],
  total: 0,
  page: 0,
  pageSize: 5,
  loading: false,
  hasMore: false,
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
    const viewModel = presentOrderList(makePresentation({loading: true, orders: []}))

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
      loading: true,
      orders: [makeOrder({userName: 'A Name', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'})],
    }))

    assert.equal(viewModel.isSkeleton, false)
    assert.deepInclude(viewModel.list.at(0), {
      userName: 'A Name', paymentStatus: 'unpaid', fulfillmentStatus: 'pending',
    })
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
    assert.equal(createdDate, '2023-11-12, 08:12')

    const {list: [{createdDate: anotherCreatedDate}]} = presentOrderList(makePresentation({
      orders: [makeOrder({createdDate: '2024-12-24T17:57:03.444Z'})],
    }))
    assert.equal(anotherCreatedDate, '2024-12-24, 17:57')
  })

  test('format sum', () => {
    const {list: [{sum: zeroSum}]} = presentOrderList(makePresentation({
      orders: [makeOrder({sum: 0})],
    }))
    assert.equal(zeroSum, '0.00')

    const {list: [{sum}]} = presentOrderList(makePresentation({
      orders: [makeOrder({sum: 1.123})],
    }))
    assert.equal(sum, '1.12')

    const {list: [{sum: roundedSum}]} = presentOrderList(makePresentation({
      orders: [makeOrder({sum: 1.125})],
    }))
    assert.equal(roundedSum, '1.13')
  })

  test('allow loading more only when there are more orders, nothing is loading and there is no error', () => {
    assert.isTrue(presentOrderList(makePresentation({hasMore: true})).canLoadMore)
    assert.isFalse(presentOrderList(makePresentation({hasMore: false})).canLoadMore)
    assert.isFalse(presentOrderList(makePresentation({hasMore: true, loading: true})).canLoadMore)
    assert.isFalse(presentOrderList(makePresentation({
      hasMore: true, error: {message: 'Failed'},
    })).canLoadMore)
  })

  test('show loading more only when loading with orders already listed', () => {
    assert.isFalse(presentOrderList(makePresentation({loading: true})).isLoadingMore)
    assert.isFalse(presentOrderList(makePresentation({orders: [makeOrder()]})).isLoadingMore)
    assert.isTrue(presentOrderList(makePresentation({loading: true, orders: [makeOrder()]})).isLoadingMore)
  })

  test('present displayed orders count in view model', () => {
    assert.equal(presentOrderList(makePresentation({orders: []})).displayed, 0)
    assert.equal(presentOrderList(makePresentation({
      orders: [makeOrder({id: '1'}), makeOrder({id: '2'})],
      total: 10,
    })).displayed, 2)
    assert.equal(presentOrderList(makePresentation({
      orders: [makeOrder({id: '1'}), makeOrder({id: '2'}), makeOrder({id: '3'}), makeOrder({id: '4'}), makeOrder({id: '5'})],
      total: 10,
    })).displayed, 5)
  })

  test('present current page and total pages in view model', () => {
    assert.deepInclude(presentOrderList(makePresentation({page: 0, pageSize: 5, total: 0})), {
      currentPage: 0, totalPages: 0,
    })
    assert.deepInclude(presentOrderList(makePresentation({page: 2, pageSize: 5, total: 50})), {
      currentPage: 2, totalPages: 10,
    })
    assert.deepInclude(presentOrderList(makePresentation({page: 1, pageSize: 5, total: 23})), {
      currentPage: 1, totalPages: 5,
    })
    assert.deepInclude(presentOrderList(makePresentation({page: 5, pageSize: 5, total: 23})), {
      currentPage: 5, totalPages: 5,
    })
  })
})
