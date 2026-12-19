import {assert} from 'chai'
import {OrderPresentation} from './order-presentation.js'
import {OrderStub} from './test-fixtures.js'

suite('order presentation', () => {
  suite('from order', () => {
    test('present no status before rendering', () => {
      assert.deepEqual(OrderPresentation.fromOrder(OrderStub.make()), {status: undefined})
    })

    test('present loading', () => {
      assert.deepEqual(OrderPresentation.fromOrder(OrderStub.make({busy: true})), {status: 'loading'})
    })

    test('present loading failure', () => {
      const order = OrderStub.make({error: {message: 'Oj vej', code: 'code'}})
      assert.deepEqual(OrderPresentation.fromOrder(order), {status: 'failed', error: {message: 'Oj vej', code: 'code'}})
    })

    test('present unchanged order for editing', () => {
      const data = OrderStub.makeData()
      assert.deepEqual(OrderPresentation.fromOrder(OrderStub.make({data})), {
        status: 'editing',
        order: data,
        canSave: false,
        closeNeedsConfirmation: false,
        fieldErrors: {},
      })
    })

    test('allow saving changed order', () => {
      const order = OrderStub.make({data: {paymentStatus: 'paid'}, originalData: {paymentStatus: 'unpaid'}})
      assert.isTrue(OrderPresentation.fromOrder(order).canSave)
    })

    test('present field errors of changed order', () => {
      const fieldErrors = {shippingAddress: {code: 'required', message: 'Shipping address is required'}}
      const order = OrderStub.make({data: {shippingAddress: ''}, originalData: {shippingAddress: 'address'}, fieldErrors})
      assert.deepInclude(OrderPresentation.fromOrder(order), {canSave: false, closeNeedsConfirmation: true, fieldErrors})
    })

    test('present saving order', () => {
      const order = OrderStub.make({data: {paymentStatus: 'paid'}, originalData: {paymentStatus: 'unpaid'}, busy: true})
      assert.deepEqual(OrderPresentation.fromOrder(order), {
        status: 'saving',
        order: {paymentStatus: 'paid'},
        canSave: false,
        closeNeedsConfirmation: true,
        fieldErrors: {},
      })
    })
  })
})
