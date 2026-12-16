import {assert} from 'chai'
import {presentOrder} from './presenter.js'

const makeOrder = (overrides = {}) => ({
  id: 'id',
  createdDate: '',
  updatedDate: '',
  user: {id: 'u1', name: 'A Name', billingAddress: 'billing address'},
  sum: 0,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  shippingAddress: 'shipping address',
  ...overrides,
})

const makeEditingPresentation = ({order = {}, canSave = false, fieldErrors = {}, status = 'editing'} = {}) => ({
  status,
  order: makeOrder(order),
  canSave,
  fieldErrors,
})

suite('present order', () => {
  test('build view model', () => {
    const viewModel = presentOrder(makeEditingPresentation({
      order: {
        id: 'id',
        user: {id: 'u1', name: 'A Name', billingAddress: 'billing address'},
        paymentStatus: 'unpaid',
        fulfillmentStatus: 'pending',
        shippingAddress: 'shipping address',
      },
    }))
    assert.equal(viewModel.dataIsEmpty, false)
    assert.equal(viewModel.loading, false)
    assert.deepInclude(viewModel.data, {
      id: 'id',
      user: 'A Name',
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'pending',
      shippingAddress: 'shipping address',
      billingAddress: 'billing address',
    })

    const anotherViewModel = presentOrder(makeEditingPresentation({
      order: {
        id: 'anotherId',
        user: {id: 'u2', name: 'Another Name', billingAddress: 'another billing address'},
        paymentStatus: 'paid',
        fulfillmentStatus: 'fulfilled',
        shippingAddress: 'another shipping address',
      },
    }))
    assert.deepInclude(anotherViewModel.data, {
      id: 'anotherId',
      user: 'Another Name',
      paymentStatus: 'paid',
      fulfillmentStatus: 'fulfilled',
      shippingAddress: 'another shipping address',
      billingAddress: 'another billing address',
    })
  })

  test('build view model for loading and failed states', () => {
    const loadingViewModel = presentOrder({status: 'loading'})
    assert.deepEqual(loadingViewModel.data, {})
    assert.equal(loadingViewModel.dataIsEmpty, true)
    assert.equal(loadingViewModel.loading, true)
    assert.equal(loadingViewModel.canSave, false)

    const failedViewModel = presentOrder({
      status: 'failed',
      error: {message: 'Order not found', code: 'not-found'},
    })
    assert.deepEqual(failedViewModel.data, {})
    assert.equal(failedViewModel.dataIsEmpty, true)
    assert.equal(failedViewModel.loading, false)
    assert.deepEqual(failedViewModel.error, {message: 'Order not found', code: 'not-found'})
  })

  test('expose canSave and field errors state', () => {
    const withErrors = presentOrder(makeEditingPresentation({
      canSave: false,
      fieldErrors: {shippingAddress: {code: 'required', message: 'Required'}},
    }))
    assert.equal(withErrors.canSave, false)
    assert.equal(withErrors.hasFieldErrors, true)

    const readyToSave = presentOrder(makeEditingPresentation({canSave: true}))
    assert.equal(readyToSave.canSave, true)
    assert.equal(readyToSave.hasFieldErrors, false)

    const saving = presentOrder(makeEditingPresentation({status: 'saving', canSave: false}))
    assert.equal(saving.loading, true)
    assert.equal(saving.dataIsEmpty, false)
    assert.equal(saving.canSave, false)
  })

  test('format created date', () => {
    const {data: {createdDate: emptyCreatedDate}} = presentOrder(makeEditingPresentation({
      order: {createdDate: ''},
    }))
    assert.equal(emptyCreatedDate, '')

    const {data: {createdDate}} = presentOrder(makeEditingPresentation({
      order: {createdDate: '2023-11-12T08:12:01.010Z'},
    }))
    assert.equal(createdDate, '2023-11-12, 08:12')

    const {data: {createdDate: anotherCreatedDate}} = presentOrder(makeEditingPresentation({
      order: {createdDate: '2024-12-24T17:57:03.444Z'},
    }))
    assert.equal(anotherCreatedDate, '2024-12-24, 17:57')
  })

  test('format updated date', () => {
    const {data: {updatedDate: emptyUpdatedDate}} = presentOrder(makeEditingPresentation({
      order: {updatedDate: ''},
    }))
    assert.equal(emptyUpdatedDate, '')

    const {data: {updatedDate}} = presentOrder(makeEditingPresentation({
      order: {updatedDate: '2023-11-12T08:12:01.010Z'},
    }))
    assert.equal(updatedDate, '2023-11-12, 08:12')

    const {data: {updatedDate: anotherUpdatedDate}} = presentOrder(makeEditingPresentation({
      order: {updatedDate: '2024-12-24T17:57:03.444Z'},
    }))
    assert.equal(anotherUpdatedDate, '2024-12-24, 17:57')
  })

  test('format sum', () => {
    const {data: {sum: zeroSum}} = presentOrder(makeEditingPresentation({
      order: {sum: 0},
    }))
    assert.equal(zeroSum, '0.00')

    const {data: {sum}} = presentOrder(makeEditingPresentation({
      order: {sum: 1.123},
    }))
    assert.equal(sum, '1.12')

    const {data: {sum: roundedSum}} = presentOrder(makeEditingPresentation({
      order: {sum: 1.125},
    }))
    assert.equal(roundedSum, '1.13')
  })
})
