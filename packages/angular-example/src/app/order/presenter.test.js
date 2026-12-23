import {assert} from 'chai'
import {presentOrder} from './presenter.js'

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

suite('present order', () => {
  test('render loading state when status is undefined or loading', () => {
    assert.equal(presentOrder({status: undefined}).state, 'loading')
    assert.equal(presentOrder({status: 'loading'}).state, 'loading')
  })

  test('render error state when loading failed', () => {
    const viewModel = presentOrder({
      status: 'failed',
      error: {message: 'Order not found', code: 'not-found'},
    })

    assert.equal(viewModel.state, 'error')
    assert.deepEqual(viewModel.error, {
      title: 'Order loading failed with error',
      description: 'Order not found (not-found)',
    })
  })

  test('render error description without code when code is missing', () => {
    const viewModel = presentOrder({
      status: 'failed',
      error: {message: 'Network error'},
    })

    assert.equal(viewModel.error.description, 'Network error')
  })

  test('render content when editing or saving', () => {
    assert.equal(presentOrder(makeEditingPresentation({status: 'editing'})).state, 'content')
    assert.equal(presentOrder(makeEditingPresentation({status: 'saving'})).state, 'content')
  })

  test('present content data', () => {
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

  test('format created and updated dates', () => {
    const {data} = presentOrder(makeEditingPresentation({
      order: {
        createdDate: '2023-11-12T08:12:01.010Z',
        updatedDate: '2024-12-24T17:57:03.444Z',
      },
    }))

    assert.equal(data.createdDate, '2023-11-12, 08:12')
    assert.equal(data.updatedDate, '2024-12-24, 17:57')
  })

  test('format sum', () => {
    assert.equal(presentOrder(makeEditingPresentation({order: {sum: 0}})).data.sum, '$0.00')
    assert.equal(presentOrder(makeEditingPresentation({order: {sum: 1.123}})).data.sum, '$1.12')
    assert.equal(presentOrder(makeEditingPresentation({order: {sum: 1.125}})).data.sum, '$1.13')
    assert.equal(presentOrder(makeEditingPresentation({order: {sum: 1234.5}})).data.sum, '$1,234.50')
  })

  test('disable controls appropriately for loading, editing, saving, and failed states', () => {
    const loading = presentOrder({status: 'loading'})
    assert.equal(loading.closeButton.disabled, true)
    assert.equal(loading.closeButton.label, 'Close')
    assert.equal(loading.saveButton.disabled, true)

    const failed = presentOrder({status: 'failed', error: {message: 'boom'}})
    assert.equal(failed.closeButton.disabled, false)
    assert.equal(failed.saveButton.disabled, true)

    const editingUnchanged = presentOrder(makeEditingPresentation({canSave: false}))
    assert.equal(editingUnchanged.closeButton.disabled, false)
    assert.equal(editingUnchanged.saveButton.disabled, true)
    assert.equal(editingUnchanged.disabled, false)

    const editingChanged = presentOrder(makeEditingPresentation({canSave: true}))
    assert.equal(editingChanged.closeButton.disabled, false)
    assert.equal(editingChanged.saveButton.disabled, false)
    assert.equal(editingChanged.saveButton.label, 'Save')

    const saving = presentOrder(makeEditingPresentation({status: 'saving', canSave: false}))
    assert.equal(saving.closeButton.disabled, true)
    assert.equal(saving.saveButton.disabled, true)
    assert.equal(saving.saveButton.label, 'Saving...')
    assert.equal(saving.disabled, true)
  })

  test('expose field errors when editing', () => {
    const fieldErrors = {shippingAddress: {code: 'required', message: 'Shipping address is required'}}
    const viewModel = presentOrder(makeEditingPresentation({fieldErrors}))

    assert.deepEqual(viewModel.fieldErrors, fieldErrors)
  })
})
