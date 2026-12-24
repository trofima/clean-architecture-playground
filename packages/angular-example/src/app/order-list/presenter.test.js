import {expect} from 'vitest'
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
  test('render order items when list is loaded', () => {
    const viewModel = presentOrderList(makePresentation({
      orders: [
        makeOrder({id: '1', userName: 'A Name', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
        makeOrder({id: '2', userName: 'Another Name', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'}),
      ],
      total: 2,
    }))

    expect(viewModel.list.at(0)).toMatchObject({
      id: '1', userName: 'A Name', paymentStatus: 'unpaid', fulfillmentStatus: 'pending',
    })
    expect(viewModel.list.at(1)).toMatchObject({
      id: '2', userName: 'Another Name', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled',
    })
  })

  test('keep rendering orders when list is updating', () => {
    const viewModel = presentOrderList(makePresentation({
      loading: 'refresh',
      orders: [makeOrder({userName: 'A Name', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'})],
    }))

    expect(viewModel.list.at(0)).toMatchObject({
      userName: 'A Name', paymentStatus: 'unpaid', fulfillmentStatus: 'pending',
    })
  })

  test('present empty string when user name is missing', () => {
    const {list: [{userName}]} = presentOrderList(makePresentation({
      orders: [makeOrder({userName: undefined})],
    }))

    expect(userName).toBe('')
  })

  test('format date', () => {
    const {list: [{createdDate: emptyCreatedDate}]} = presentOrderList(makePresentation({
      orders: [makeOrder({createdDate: ''})],
    }))
    expect(emptyCreatedDate).toBe('')

    const {list: [{createdDate}]} = presentOrderList(makePresentation({
      orders: [makeOrder({createdDate: '2023-11-12T08:12:01.010Z'})],
    }))
    expect(createdDate).toBe('2023-11-12, 08:12')

    const {list: [{createdDate: anotherCreatedDate}]} = presentOrderList(makePresentation({
      orders: [makeOrder({createdDate: '2024-12-24T17:57:03.444Z'})],
    }))
    expect(anotherCreatedDate).toBe('2024-12-24, 17:57')
  })

  test('format sum', () => {
    const {list: [{sum: zeroSum}]} = presentOrderList(makePresentation({
      orders: [makeOrder({sum: 0})],
    }))
    expect(zeroSum).toBe('$0.00')

    const {list: [{sum}]} = presentOrderList(makePresentation({
      orders: [makeOrder({sum: 1.123})],
    }))
    expect(sum).toBe('$1.12')

    const {list: [{sum: roundedSum}]} = presentOrderList(makePresentation({
      orders: [makeOrder({sum: 1.125})],
    }))
    expect(roundedSum).toBe('$1.13')

    const {list: [{sum: thousands}]} = presentOrderList(makePresentation({
      orders: [makeOrder({sum: 1234.5})],
    }))
    expect(thousands).toBe('$1,234.50')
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

  test('present displayed orders count in view model', () => {
    expect(presentOrderList(makePresentation({orders: []})).displayed).toBe(0)
    expect(presentOrderList(makePresentation({
      orders: [makeOrder({id: '1'}), makeOrder({id: '2'})],
      total: 10,
    })).displayed).toBe(2)
    expect(presentOrderList(makePresentation({
      orders: [makeOrder({id: '1'}), makeOrder({id: '2'}), makeOrder({id: '3'}), makeOrder({id: '4'}), makeOrder({id: '5'})],
      total: 10,
    })).displayed).toBe(5)
  })

  test('present current page and total pages in view model', () => {
    expect(presentOrderList(makePresentation({page: 0, totalPages: 0}))).toMatchObject({
      currentPage: 0, totalPages: 0,
    })
    expect(presentOrderList(makePresentation({page: 2, totalPages: 10}))).toMatchObject({
      currentPage: 2, totalPages: 10,
    })
  })

  test('keep presented items of unchanged orders and present changed ones anew', () => {
    const unchanged = makeOrder({id: '1'})
    const before = makeOrder({id: '2'})
    const after = {...before, updating: true}

    const first = presentOrderList(makePresentation({orders: [unchanged, before]}))
    const second = presentOrderList(makePresentation({orders: [unchanged, after]}))

    expect(second.list[0]).toBe(first.list[0])
    expect(second.list[1]).not.toBe(first.list[1])
    expect(second.list[1].updating).toBe(true)
  })

  test('tone paid and fulfilled statuses as success and the rest as pending', () => {
    const viewModel = presentOrderList(makePresentation({
      orders: [
        makeOrder({id: '1', paymentStatus: 'paid', fulfillmentStatus: 'pending'}),
        makeOrder({id: '2', paymentStatus: 'unpaid', fulfillmentStatus: 'fulfilled'}),
      ],
    }))

    expect(viewModel.list.at(0)).toMatchObject({paymentTone: 'success', fulfillmentTone: 'pending'})
    expect(viewModel.list.at(1)).toMatchObject({paymentTone: 'pending', fulfillmentTone: 'success'})
  })

  test('present the user initial for the avatar, or nothing when the user name is missing', () => {
    const viewModel = presentOrderList(makePresentation({
      orders: [makeOrder({id: '1', userName: 'evan Gutmann'}), makeOrder({id: '2', userName: undefined})],
    }))

    expect(viewModel.list.at(0).userInitial).toBe('E')
    expect(viewModel.list.at(1).userInitial).toBe('')
  })

  ;[
    {description: 'while the list loads', loading: 'list', refreshing: true},
    {description: 'while it refreshes', loading: 'refresh', refreshing: true},
    {description: 'not while more orders load', loading: 'more', refreshing: false},
    {description: 'not while nothing loads', loading: undefined, refreshing: false},
  ].forEach(({description, loading, refreshing}) => {
    test(`show refreshing ${description}`, () => {
      expect(presentOrderList(makePresentation({loading})).refreshing).toBe(refreshing)
    })
  })
})
