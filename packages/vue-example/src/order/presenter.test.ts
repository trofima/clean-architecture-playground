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
  fieldErrors,
})

describe('presentOrder', () => {
  it('renders loading, error, and content states with formatted fields', () => {
    assert.equal(presentOrder({status: undefined}).state, 'loading')
    assert.equal(presentOrder({status: 'loading'}).state, 'loading')

    const failed = presentOrder({status: 'failed', error: {message: 'Order not found', code: 'not-found'}})
    assert.equal(failed.state, 'error')
    assert.deepEqual(failed.error, {
      title: 'Order loading failed with error',
      description: 'Order not found (not-found)',
    })

    const editing = presentOrder(makeEditingPresentation({
      canSave: true,
      order: {
        id: '1',
        createdDate: '2023-11-12T08:12:01.010Z',
        updatedDate: '2024-12-24T17:57:03.444Z',
        sum: 1234.5,
      },
    }))
    assert.equal(editing.state, 'content')
    assert.equal(editing.saveButton.disabled, false)
    assert.equal(editing.data?.sum, '$1,234.50')
    assert.equal(editing.data?.createdDate, '2023-11-12, 08:12')
  })

  it('disables controls appropriately while saving and exposes field errors', () => {
    const fieldErrors = {shippingAddress: {code: 'required', message: 'Shipping address is required'}}
    const saving = presentOrder(makeEditingPresentation({status: 'saving', canSave: false, fieldErrors}))

    assert.equal(saving.backButton.disabled, true)
    assert.equal(saving.saveButton.disabled, true)
    assert.equal(saving.saveButton.label, 'Saving...')
    assert.equal(saving.disabled, true)
    assert.deepEqual(saving.fieldErrors, fieldErrors)
  })
})
