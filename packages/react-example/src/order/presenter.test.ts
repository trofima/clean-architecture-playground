import {assert, describe, it} from 'vitest'
import type {
  EditableOrderField,
  FieldError,
  OrderDetails,
  OrderPresentation,
} from '@clean-architecture-playground/core'
import {presentOrder} from './presenter'

const makeOrderDetails = (overrides: Partial<OrderDetails> = {}): OrderDetails => ({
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

const makeEditingPresentation = ({
  order = {},
  canSave = false,
  fieldErrors = {},
  status = 'editing',
}: {
  order?: Partial<OrderDetails>
  canSave?: boolean
  fieldErrors?: Partial<Record<EditableOrderField, FieldError>>
  status?: 'editing' | 'saving'
} = {}): OrderPresentation => ({
  status,
  order: makeOrderDetails(order),
  canSave,
  closeNeedsConfirmation: false,
  fieldErrors,
})

describe('presentOrder', () => {
  it('renders loading state when status is undefined or loading', () => {
    assert.equal(presentOrder({status: undefined}).state, 'loading')
    assert.equal(presentOrder({status: 'loading'}).state, 'loading')
  })

  it('renders error state when loading failed', () => {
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

  it('renders error description without code when code is missing', () => {
    const viewModel = presentOrder({
      status: 'failed',
      error: {message: 'Network error'},
    })

    assert.equal(viewModel.error?.description, 'Network error')
  })

  it('renders content when editing or saving', () => {
    assert.equal(presentOrder(makeEditingPresentation({status: 'editing'})).state, 'content')
    assert.equal(presentOrder(makeEditingPresentation({status: 'saving'})).state, 'content')
  })

  it('presents content data, dates, and currency sum', () => {
    const viewModel = presentOrder(makeEditingPresentation({
      order: {
        id: '1',
        createdDate: '2023-11-12T08:12:01.010Z',
        updatedDate: '2024-12-24T17:57:03.444Z',
        sum: 1234.5,
        user: {id: 'u1', name: 'A Name', billingAddress: 'billing address'},
        paymentStatus: 'unpaid',
        fulfillmentStatus: 'pending',
        shippingAddress: 'shipping address',
      },
    }))

    assert.deepEqual(viewModel.data, {
      id: '1',
      user: 'A Name',
      billingAddress: 'billing address',
      createdDate: '2023-11-12, 08:12',
      updatedDate: '2024-12-24, 17:57',
      sum: '$1,234.50',
      paymentStatus: 'unpaid',
      fulfillmentStatus: 'pending',
      shippingAddress: 'shipping address',
    })
  })

  it('disables controls appropriately for loading, editing, saving, and failed states', () => {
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

  it('exposes field errors when editing', () => {
    const fieldErrors = {shippingAddress: {code: 'required', message: 'Shipping address is required'}}
    const viewModel = presentOrder(makeEditingPresentation({fieldErrors}))

    assert.deepEqual(viewModel.fieldErrors, fieldErrors)
  })
})
