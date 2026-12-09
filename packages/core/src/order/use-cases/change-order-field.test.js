import {assert} from 'chai'
import {InputError} from '../../errors/input-error.js'
import {assertCoreError} from '../../errors/test-fixtures.js'
import {OrderPresentation} from '../order-presentation.js'
import {setupOrder} from '../test-fixtures.js'

suite('change order field', () => {
  ;[{
    data: {paymentStatus: 'unpaid'},
    changes: [['paymentStatus', 'paid']],
    expectedData: {paymentStatus: 'paid'},
  }, {
    data: {paymentStatus: 'paid'},
    changes: [['paymentStatus', 'unpaid']],
    expectedData: {paymentStatus: 'unpaid'},
  }, {
    data: {fulfillmentStatus: 'pending'},
    changes: [['fulfillmentStatus', 'fulfilled']],
    expectedData: {fulfillmentStatus: 'fulfilled'},
  }, {
    data: {fulfillmentStatus: 'fulfilled'},
    changes: [['fulfillmentStatus', 'pending']],
    expectedData: {fulfillmentStatus: 'pending'},
  }, {
    data: {paymentStatus: 'unpaid', fulfillmentStatus: 'pending'},
    changes: [['paymentStatus', 'paid'], ['fulfillmentStatus', 'fulfilled']],
    expectedData: {paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'},
  }, {
    data: {shippingAddress: 'old address'},
    changes: [['shippingAddress', 'new address']],
    expectedData: {shippingAddress: 'new address'},
  }].forEach(({data, changes, expectedData}) => {
    test('update field value', () => {
      const {order, presentation} = setupOrder({presentation: OrderPresentation.make({data})})

      changes.forEach(([name, value]) => order.changeField(name, value))

      assert.deepEqual(presentation.get().data, expectedData)
    })
  })

  ;[{
    data: {paymentStatus: 'unpaid'},
    changes: [['paymentStatus', 'paid']],
    hasChanges: true,
  }, {
    data: {paymentStatus: 'unpaid'},
    changes: [['paymentStatus', 'paid'], ['paymentStatus', 'unpaid']],
    hasChanges: false,
  }, {
    data: {paymentStatus: 'unpaid', fulfillmentStatus: 'pending'},
    changes: [['paymentStatus', 'paid'], ['fulfillmentStatus', 'fulfilled'], ['paymentStatus', 'unpaid']],
    hasChanges: true,
  }].forEach(({data, changes, hasChanges}) => {
    test('determine if order has changes', () => {
      const {order, presentation} = setupOrder({presentation: OrderPresentation.make({data})})

      changes.forEach(([name, value]) => order.changeField(name, value))

      assert.equal(presentation.get().hasChanges, hasChanges)
    })
  })

  ;['id', 'createdDate', 'updatedDate', 'user', 'sum', 'unknown'].forEach((name) => {
    test(`reject change of not editable field: ${name}`, () => {
      const initialPresentation = OrderPresentation.make({data: {paymentStatus: 'unpaid'}})
      const {order, presentation} = setupOrder({presentation: initialPresentation})

      assertCoreError(() => order.changeField(name, 'value'), {
        type: InputError,
        message: `Order field "${name}" is not editable`,
        code: 'field-not-editable',
      })
      assert.deepEqual(presentation.get(), initialPresentation)
    })
  })

  ;[{
    name: 'paymentStatus',
    value: 'refunded',
    fieldError: {code: 'not-allowed-value', message: 'Payment status must be one of: paid, unpaid'},
  }, {
    name: 'fulfillmentStatus',
    value: 'shipped',
    fieldError: {code: 'not-allowed-value', message: 'Fulfillment status must be one of: pending, fulfilled'},
  }, {
    name: 'shippingAddress',
    value: '  ',
    fieldError: {code: 'required', message: 'Shipping address is required'},
  }].forEach(({name, value, fieldError}) => {
    test(`present error for invalid value: ${name}`, () => {
      const {order, presentation} = setupOrder({presentation: OrderPresentation.make({data: {[name]: 'initial'}})})

      order.changeField(name, value)

      assert.deepEqual(presentation.get().fieldErrors, {[name]: fieldError})
      assert.equal(presentation.get().data[name], value)
    })
  })

  test('remove field error when value becomes valid', () => {
    const {order, presentation} = setupOrder({presentation: OrderPresentation.make({data: {paymentStatus: 'unpaid'}})})

    order.changeField('paymentStatus', 'refunded')
    order.changeField('paymentStatus', 'paid')

    assert.deepEqual(presentation.get().fieldErrors, {})
  })

  test('keep errors of other fields', () => {
    const {order, presentation} = setupOrder({presentation: OrderPresentation.make({
      data: {paymentStatus: 'unpaid', shippingAddress: 'address'},
    })})

    order.changeField('paymentStatus', 'refunded')
    order.changeField('shippingAddress', '')
    order.changeField('paymentStatus', 'paid')

    assert.deepEqual(Object.keys(presentation.get().fieldErrors), ['shippingAddress'])
  })
})
