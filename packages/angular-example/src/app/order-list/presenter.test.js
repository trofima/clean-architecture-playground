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
  createdDate: '',
  userName: 'A Name',
  sum: 0,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  updating: false,
  ...overrides,
})

suite('present order list', () => {
  test('build view model', () => {
    const viewModel = presentOrderList(
      makePresentation({orders: [
        makeOrder({userName: 'A Name', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
      ]}),
    )
    assert.deepInclude(viewModel.list.at(0), {
      user: 'A Name', paymentStatus: 'unpaid', fulfillmentStatus: 'pending',
    })

    const anotherViewModel = presentOrderList(
      makePresentation({orders: [
        makeOrder({userName: 'Another Name', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'}),
      ]}),
    )
    assert.deepInclude(anotherViewModel.list.at(0), {
      user: 'Another Name', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled',
    })

    const allViewModel = presentOrderList(
      makePresentation({orders: [
        makeOrder({userName: 'A Name', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
        makeOrder({userName: 'Another Name', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'}),
      ]}),
    )
    assert.deepInclude(allViewModel.list.at(0), {
      user: 'A Name', paymentStatus: 'unpaid', fulfillmentStatus: 'pending',
    })
    assert.deepInclude(allViewModel.list.at(1), {
      user: 'Another Name', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled',
    })
  })

  test('format date', () => {
    const {list: [{createdDate: emptyCreatedDate}]} = presentOrderList(
      makePresentation({orders: [makeOrder({createdDate: ''})]}),
    )
    assert.equal(emptyCreatedDate, '')

    const {list: [{createdDate}]} = presentOrderList(
      makePresentation({orders: [makeOrder({createdDate: '2023-11-12T08:12:01.010Z'})]}),
    )
    assert.equal(createdDate, '2023-11-12, 08:12')

    const {list: [{createdDate: anotherCreatedDate}]} = presentOrderList(
      makePresentation({orders: [makeOrder({createdDate: '2024-12-24T17:57:03.444Z'})]}),
    )
    assert.equal(anotherCreatedDate, '2024-12-24, 17:57')
  })

  test('format sum', () => {
    const {list: [{sum: zeroSum}]} = presentOrderList(
      makePresentation({orders: [makeOrder({sum: 0})]}),
    )
    assert.equal(zeroSum, '0.00')

    const {list: [{sum}]} = presentOrderList(
      makePresentation({orders: [makeOrder({sum: 1.123})]}),
    )
    assert.equal(sum, '1.12')

    const {list: [{sum: roundedSum}]} = presentOrderList(
      makePresentation({orders: [makeOrder({sum: 1.125})]}),
    )
    assert.equal(roundedSum, '1.13')
  })

  test('render placeholder items, when loading for the first time', () => {
    const {list} = presentOrderList(
      makePresentation({orders: [], loading: true}),
    )
    assert.deepEqual(list, [
      {createdDate: '...', user: '...', sum: '...', paymentStatus: '...', fulfillmentStatus: '...'},
      {createdDate: '...', user: '...', sum: '...', paymentStatus: '...', fulfillmentStatus: '...'},
      {createdDate: '...', user: '...', sum: '...', paymentStatus: '...', fulfillmentStatus: '...'},
    ])

    const {list: emptyList} = presentOrderList(
      makePresentation({orders: [], loading: false}),
    )
    assert.deepEqual(emptyList, [])
  })
})
