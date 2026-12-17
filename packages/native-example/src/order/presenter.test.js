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

    assert.equal(data.createdDate, 'Nov 12, 2023, 8:12 AM')
    assert.equal(data.updatedDate, 'Dec 24, 2024, 5:57 PM')
  })

  test('format sum', () => {
    assert.equal(presentOrder(makeEditingPresentation({order: {sum: 0}})).data.sum, '$0.00')
    assert.equal(presentOrder(makeEditingPresentation({order: {sum: 1.123}})).data.sum, '$1.12')
    assert.equal(presentOrder(makeEditingPresentation({order: {sum: 1.125}})).data.sum, '$1.13')
  })

  test('disable controls appropriately for loading, editing, saving, and failed states', () => {
    const loading = presentOrder({status: 'loading'})
    assert.equal(loading.backButton.disabled, true)
    assert.equal(loading.saveButton.disabled, true)

    const failed = presentOrder({status: 'failed', error: {message: 'boom'}})
    assert.equal(failed.backButton.disabled, false)
    assert.equal(failed.saveButton.disabled, true)

    const editingUnchanged = presentOrder(makeEditingPresentation({canSave: false}))
    assert.equal(editingUnchanged.backButton.disabled, false)
    assert.equal(editingUnchanged.saveButton.disabled, true)
    assert.equal(editingUnchanged.disabled, false)

    const editingChanged = presentOrder(makeEditingPresentation({canSave: true}))
    assert.equal(editingChanged.backButton.disabled, false)
    assert.equal(editingChanged.saveButton.disabled, false)
    assert.equal(editingChanged.saveButton.label, 'Save')

    const saving = presentOrder(makeEditingPresentation({status: 'saving', canSave: false}))
    assert.equal(saving.backButton.disabled, true)
    assert.equal(saving.saveButton.disabled, true)
    assert.equal(saving.saveButton.label, 'Saving...')
    assert.equal(saving.disabled, true)
  })

  test('present validity and error message of every editable field', () => {
    const fieldErrors = {shippingAddress: {code: 'required', message: 'Shipping address is required'}}
    const viewModel = presentOrder(makeEditingPresentation({fieldErrors}))

    assert.deepEqual(viewModel.fields, {
      paymentStatus: {error: '', invalid: false},
      fulfillmentStatus: {error: '', invalid: false},
      shippingAddress: {error: 'Shipping address is required', invalid: true},
    })
  })

  test('present missing shipping address as empty', () => {
    const viewModel = presentOrder(makeEditingPresentation({order: {shippingAddress: undefined}}))

    assert.equal(viewModel.data.shippingAddress, '')
  })
})
