import {describe, expect, it} from 'vitest'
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
    expect(presentOrder({status: undefined}).state).toBe('loading')
    expect(presentOrder({status: 'loading'}).state).toBe('loading')
  })

  it('renders error state with and without error code', () => {
    const withCode = presentOrder({
      status: 'failed',
      error: {message: 'Order not found', code: 'not-found'},
    })
    expect(withCode.state).toBe('error')
    expect(withCode.error).toEqual({
      title: 'Order loading failed with error',
      description: 'Order not found (not-found)',
    })

    const withoutCode = presentOrder({
      status: 'failed',
      error: {message: 'Network error'},
    })
    expect(withoutCode.error?.description).toBe('Network error')
  })

  it('renders content data, formatted dates, and currency sum', () => {
    const editing = presentOrder(makeEditingPresentation({
      canSave: true,
      order: {
        id: '1',
        createdDate: '2023-11-12T08:12:01.010Z',
        updatedDate: '2024-12-24 17:57:03.444Z',
        sum: 1234.5,
        user: {id: 'u1', name: 'A Name', billingAddress: 'billing address'},
        paymentStatus: 'paid',
        fulfillmentStatus: 'fulfilled',
        shippingAddress: 'shipping address',
      },
    }))

    expect(editing.state).toBe('content')
    expect(editing.saving).toBe(false)
    expect(editing.data).toEqual({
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
    expect(loading.backButton.disabled).toBe(true)
    expect(loading.saveButton.disabled).toBe(true)

    const failed = presentOrder({status: 'failed', error: {message: 'boom'}})
    expect(failed.backButton.disabled).toBe(false)
    expect(failed.saveButton.disabled).toBe(true)

    const unchanged = presentOrder(makeEditingPresentation({canSave: false}))
    expect(unchanged.backButton.disabled).toBe(false)
    expect(unchanged.saveButton.disabled).toBe(true)
    expect(unchanged.disabled).toBe(false)

    const changed = presentOrder(makeEditingPresentation({canSave: true}))
    expect(changed.saveButton.disabled).toBe(false)
    expect(changed.saveButton.label).toBe('Save')

    const fieldErrors = {shippingAddress: {code: 'required', message: 'Shipping address is required'}}
    const saving = presentOrder(makeEditingPresentation({status: 'saving', canSave: false, fieldErrors}))
    expect(saving.saving).toBe(true)
    expect(saving.backButton.disabled).toBe(true)
    expect(saving.saveButton.disabled).toBe(true)
    expect(saving.saveButton.label).toBe('Saving...')
    expect(saving.disabled).toBe(true)
    expect(saving.fieldErrors).toEqual(fieldErrors)
  })
})
