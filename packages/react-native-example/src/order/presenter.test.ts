import {describe, expect, it} from 'vitest'
import type {OrderPresentation} from '@clean-architecture-playground/core'
import {presentOrder} from './presenter'

describe('presentOrder', () => {
  it('presents loading state with both buttons disabled', () => {
    const vm = presentOrder({status: 'loading'})
    expect(vm.state).toBe('loading')
    expect(vm.backButton.disabled).toBe(true)
    expect(vm.saveButton.disabled).toBe(true)
    expect(vm.closeNeedsConfirmation).toBe(false)
  })

  it('presents editing state with formatted data and field errors', () => {
    const presentation: OrderPresentation = {
      status: 'editing',
      canSave: true,
      closeNeedsConfirmation: true,
      fieldErrors: {shippingAddress: {message: 'Required', code: 'required'}},
      order: {
        id: '7',
        createdDate: '2024-01-01T10:00:00.000Z',
        updatedDate: '2024-01-02T12:00:00.000Z',
        sum: 1234.5,
        paymentStatus: 'unpaid',
        fulfillmentStatus: 'pending',
        shippingAddress: 'Main St 1',
        user: {id: 'u1', name: 'Alice', billingAddress: 'Billing Ave 9'},
      },
    }

    const vm = presentOrder(presentation)
    expect(vm.state).toBe('content')
    expect(vm.backButton.disabled).toBe(false)
    expect(vm.saveButton.disabled).toBe(false)
    expect(vm.closeNeedsConfirmation).toBe(true)
    expect(vm.data?.sum).toBe('$1,234.50')
    expect(vm.data?.user).toBe('Alice')
    expect(vm.fieldErrors.shippingAddress?.message).toBe('Required')

    const saving = presentOrder({...presentation, status: 'saving', canSave: false})
    expect(saving.disabled).toBe(true)
    expect(saving.saveButton).toEqual({disabled: true, label: 'Saving...'})
    expect(saving.backButton.disabled).toBe(true)
    expect(saving.data).toEqual(vm.data)
  })

  it('presents error state with code suffix', () => {
    const vm = presentOrder({
      status: 'failed',
      error: {message: 'Order "999" is not found', code: 'not-found'},
    })
    expect(vm.state).toBe('error')
    expect(vm.error?.title).toBe('Order loading failed with error')
    expect(vm.error?.description).toBe('Order "999" is not found (not-found)')
    expect(presentOrder({status: 'failed', error: {message: 'Offline'}}).error?.description).toBe('Offline')
  })
})
