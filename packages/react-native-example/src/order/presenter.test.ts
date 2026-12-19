import {assert, describe, it} from 'vitest'
import type {OrderPresentation} from '@clean-architecture-playground/core'
import {presentOrder} from './presenter'

describe('presentOrder', () => {
  it('presents loading state with both buttons disabled', () => {
    const vm = presentOrder({status: 'loading'})
    assert.equal(vm.state, 'loading')
    assert.isTrue(vm.backButton.disabled)
    assert.isTrue(vm.saveButton.disabled)
  })

  it('presents editing state with formatted data and field errors', () => {
    const presentation: OrderPresentation = {
      status: 'editing',
      canSave: true,
      fieldErrors: {},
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
    assert.equal(vm.state, 'content')
    assert.isFalse(vm.backButton.disabled)
    assert.isFalse(vm.saveButton.disabled)
    assert.equal(vm.data?.sum, '$1,234.50')
    assert.equal(vm.data?.user, 'Alice')
  })

  it('presents error state with code suffix', () => {
    const vm = presentOrder({
      status: 'failed',
      error: {message: 'Order "999" is not found', code: 'not-found'},
    })
    assert.equal(vm.state, 'error')
    assert.equal(vm.error?.title, 'Order loading failed with error')
    assert.equal(vm.error?.description, 'Order "999" is not found (not-found)')
  })
})
