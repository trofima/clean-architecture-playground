import {expect} from 'vitest'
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
    expect(presentOrder({status: undefined}).state).toBe('loading')
    expect(presentOrder({status: 'loading'}).state).toBe('loading')
  })

  test('render error state when loading failed', () => {
    const viewModel = presentOrder({
      status: 'failed',
      error: {message: 'Order not found', code: 'not-found'},
    })

    expect(viewModel.state).toBe('error')
    expect(viewModel.error).toEqual({
      title: 'Order loading failed with error',
      description: 'Order not found (not-found)',
    })
  })

  test('render error description without code when code is missing', () => {
    const viewModel = presentOrder({
      status: 'failed',
      error: {message: 'Network error'},
    })

    expect(viewModel.error.description).toBe('Network error')
  })

  test('render content when editing or saving', () => {
    expect(presentOrder(makeEditingPresentation({status: 'editing'})).state).toBe('content')
    expect(presentOrder(makeEditingPresentation({status: 'saving'})).state).toBe('content')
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

    expect(viewModel.data).toMatchObject({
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

    expect(data.createdDate).toBe('2023-11-12, 08:12')
    expect(data.updatedDate).toBe('2024-12-24, 17:57')
  })

  test('format sum', () => {
    expect(presentOrder(makeEditingPresentation({order: {sum: 0}})).data.sum).toBe('$0.00')
    expect(presentOrder(makeEditingPresentation({order: {sum: 1.123}})).data.sum).toBe('$1.12')
    expect(presentOrder(makeEditingPresentation({order: {sum: 1.125}})).data.sum).toBe('$1.13')
    expect(presentOrder(makeEditingPresentation({order: {sum: 1234.5}})).data.sum).toBe('$1,234.50')
  })

  test('disable controls appropriately for loading, editing, saving, and failed states', () => {
    const loading = presentOrder({status: 'loading'})
    expect(loading.closeButton.disabled).toBe(true)
    expect(loading.closeButton.label).toBe('Close')
    expect(loading.saveButton.disabled).toBe(true)

    const failed = presentOrder({status: 'failed', error: {message: 'boom'}})
    expect(failed.closeButton.disabled).toBe(false)
    expect(failed.saveButton.disabled).toBe(true)

    const editingUnchanged = presentOrder(makeEditingPresentation({canSave: false}))
    expect(editingUnchanged.closeButton.disabled).toBe(false)
    expect(editingUnchanged.saveButton.disabled).toBe(true)
    expect(editingUnchanged.disabled).toBe(false)

    const editingChanged = presentOrder(makeEditingPresentation({canSave: true}))
    expect(editingChanged.closeButton.disabled).toBe(false)
    expect(editingChanged.saveButton.disabled).toBe(false)
    expect(editingChanged.saveButton.label).toBe('Save')

    const saving = presentOrder(makeEditingPresentation({status: 'saving', canSave: false}))
    expect(saving.closeButton.disabled).toBe(true)
    expect(saving.saveButton.disabled).toBe(true)
    expect(saving.saveButton.label).toBe('Saving...')
    expect(saving.disabled).toBe(true)
  })

  test('expose field errors when editing', () => {
    const fieldErrors = {shippingAddress: {code: 'required', message: 'Shipping address is required'}}
    const viewModel = presentOrder(makeEditingPresentation({fieldErrors}))

    expect(viewModel.fieldErrors).toEqual(fieldErrors)
  })
})
