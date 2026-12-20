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

  it('renders error state with and without error code', () => {
    const withCode = presentOrder({
      status: 'failed',
      error: {message: 'Order not found', code: 'not-found'},
    })
    assert.equal(withCode.state, 'error')
    assert.deepEqual(withCode.error, {
      title: 'Order loading failed with error',
      description: 'Order not found (not-found)',
    })

    const withoutCode = presentOrder({
      status: 'failed',
      error: {message: 'Network error'},
    })
    assert.equal(withoutCode.error?.description, 'Network error')
  })

  it('renders content data, formatted dates, and currency sum', () => {
    const editing = presentOrder(makeEditingPresentation({
      canSave: true,
      order: {
        id: '1',
        createdDate: '2023-11-12T08:12:01.010Z',
        updatedDate: '2024-12-24T17:57:03.444Z',
        sum: 1234.5,
        user: {id: 'u1', name: 'A Name', billingAddress: 'billing address'},
        paymentStatus: 'paid',
        fulfillmentStatus: 'fulfilled',
        shippingAddress: 'shipping address',
      },
    }))

    assert.equal(editing.state, 'content')
    assert.equal(editing.saving, false)
    assert.deepEqual(editing.data, {
      id: '1',
      user: 'A Name',
      billingAddress: 'billing address',
      createdDate: '2023-11-12, 08:12',
      updatedDate: '2024-12-24, 17:57',
      sum: '$1,234.50',
      paymentStatus: 'paid',
      fulfillmentStatus: 'fulfilled',
      shippingAddress: 'shipping address',
    })
  })

  it('disables controls appropriately across loading, failed, editing, and saving states', () => {
    const loading = presentOrder({status: 'loading'})
    assert.equal(loading.backButton.disabled, true)
    assert.equal(loading.saveButton.disabled, true)

    const failed = presentOrder({status: 'failed', error: {message: 'boom'}})
    assert.equal(failed.backButton.disabled, false)
    assert.equal(failed.saveButton.disabled, true)

    const unchanged = presentOrder(makeEditingPresentation({canSave: false}))
    assert.equal(unchanged.backButton.disabled, false)
    assert.equal(unchanged.saveButton.disabled, true)
    assert.equal(unchanged.disabled, false)

    const changed = presentOrder(makeEditingPresentation({canSave: true}))
    assert.equal(changed.saveButton.disabled, false)
    assert.equal(changed.saveButton.label, 'Save')

    const fieldErrors = {shippingAddress: {code: 'required', message: 'Shipping address is required'}}
    const saving = presentOrder(makeEditingPresentation({status: 'saving', canSave: false, fieldErrors}))
    assert.equal(saving.saving, true)
    assert.equal(saving.backButton.disabled, true)
    assert.equal(saving.saveButton.disabled, true)
    assert.equal(saving.saveButton.label, 'Saving...')
    assert.equal(saving.disabled, true)
    assert.deepEqual(saving.fieldErrors, fieldErrors)
  })
})
