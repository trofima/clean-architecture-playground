import {assert, suite, test} from 'vitest'
import {presentOrder} from './presenter.js'

suite('present order', () => {
  test('present the loading state when there is no status yet or it is loading', () => {
    assert.equal(presentOrder({status: undefined}).state, 'loading')
    assert.equal(presentOrder({status: 'loading'}).state, 'loading')
  })

  test('present the error state when loading failed', () => {
    const viewModel = presentOrder({status: 'failed', error: {message: 'Order not found', code: 'not-found'}})

    assert.equal(viewModel.state, 'error')
    assert.deepEqual(viewModel.error, {
      title: 'Order loading failed with error',
      description: 'Order not found (not-found)',
    })
  })

  test('present the error description without a code when it is missing', () => {
    assert.equal(presentOrder({status: 'failed', error: {message: 'Network error'}}).error.description, 'Network error')
  })

  test('present the content when editing or saving', () => {
    assert.equal(presentOrder(makeEditingPresentation({status: 'editing'})).state, 'content')
    assert.equal(presentOrder(makeEditingPresentation({status: 'saving'})).state, 'content')
  })

  test('present the order data', () => {
    const viewModel = presentOrder(makeEditingPresentation({
      order: {
        id: '1',
        user: {id: 'u1', name: 'A Name', billingAddress: 'billing address'},
        paymentStatus: 'unpaid',
        fulfillmentStatus: 'pending',
        shippingAddress: 'shipping address',
      },
    }))

    assert.deepInclude(viewModel.data, {
      id: '1',
      user: 'A Name',
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'pending',
      shippingAddress: 'shipping address',
      billingAddress: 'billing address',
    })
  })

  test('present a missing shipping address as empty', () => {
    assert.equal(presentOrder(makeEditingPresentation({order: {shippingAddress: undefined}})).data.shippingAddress, '')
  })

  test('format the created and updated dates', () => {
    const {data} = presentOrder(makeEditingPresentation({
      order: {createdDate: '2023-11-12T08:12:01.010Z', updatedDate: '2024-12-24T17:57:03.444Z'},
    }))

    assert.equal(data.createdDate, '2023-11-12, 08:12')
    assert.equal(data.updatedDate, '2024-12-24, 17:57')
  })

  test('format the sum', () => {
    assert.equal(presentOrder(makeEditingPresentation({order: {sum: 0}})).data.sum, '$0.00')
    assert.equal(presentOrder(makeEditingPresentation({order: {sum: 1.123}})).data.sum, '$1.12')
    assert.equal(presentOrder(makeEditingPresentation({order: {sum: 1.125}})).data.sum, '$1.13')
  })

  test('disable the controls as fits loading, editing, saving and failing', () => {
    const loading = presentOrder({status: 'loading'})
    assert.isTrue(loading.backButton.disabled)
    assert.isTrue(loading.saveButton.disabled)

    const failed = presentOrder({status: 'failed', error: {message: 'boom'}})
    assert.isFalse(failed.backButton.disabled)
    assert.isTrue(failed.saveButton.disabled)

    const editingUnchanged = presentOrder(makeEditingPresentation({canSave: false}))
    assert.isFalse(editingUnchanged.backButton.disabled)
    assert.isTrue(editingUnchanged.saveButton.disabled)
    assert.isFalse(editingUnchanged.disabled)

    const editingChanged = presentOrder(makeEditingPresentation({canSave: true}))
    assert.isFalse(editingChanged.backButton.disabled)
    assert.isFalse(editingChanged.saveButton.disabled)
    assert.equal(editingChanged.saveButton.label, 'Save')

    const saving = presentOrder(makeEditingPresentation({status: 'saving', canSave: false}))
    assert.isTrue(saving.backButton.disabled)
    assert.isTrue(saving.saveButton.disabled)
    assert.equal(saving.saveButton.label, 'Saving...')
    assert.isTrue(saving.disabled)
  })

  test('present the error of every editable field that has one', () => {
    const fieldErrors = {shippingAddress: {code: 'required', message: 'Shipping address is required'}}

    assert.deepEqual(presentOrder(makeEditingPresentation({fieldErrors})).fields, {
      paymentStatus: {error: undefined},
      fulfillmentStatus: {error: undefined},
      shippingAddress: {error: 'Shipping address is required'},
    })
  })

  test('present no field errors without content', () => {
    assert.isUndefined(presentOrder({status: 'loading'}).fields.shippingAddress.error)
  })
})

const makeOrderDetails = (overrides = {}) => ({
  id: 'orderId',
  createdDate: '2024-01-01T00:00:00.000Z',
  updatedDate: '2024-01-01T00:00:00.000Z',
  user: {id: 'userId', name: 'A Name', billingAddress: 'billing address'},
  sum: 0,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  shippingAddress: 'shipping address',
  ...overrides,
})

const makeEditingPresentation = ({order = {}, canSave = false, fieldErrors = {}, status = 'editing'} = {}) => ({
  status,
  order: makeOrderDetails(order),
  canSave,
  fieldErrors,
})
