import {assert} from 'chai'
import {OrderRecordStub, UserRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {InputError} from '../../errors/input-error.js'
import {assertCoreError} from '../../errors/test-fixtures.js'
import {setupLoadedOrder, setupOrder} from '../test-fixtures.js'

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
    test('update field value', async () => {
      const {order, presentation} = await setupLoadedOrder({order: OrderRecordStub.make(data)})

      changes.forEach(([name, value]) => order.changeField(name, value))

      assert.deepInclude(presentation.get().order, expectedData)
    })
  })

  ;[{
    data: {paymentStatus: 'unpaid'},
    changes: [['paymentStatus', 'paid']],
    canSave: true,
  }, {
    data: {paymentStatus: 'unpaid'},
    changes: [['paymentStatus', 'paid'], ['paymentStatus', 'unpaid']],
    canSave: false,
  }, {
    data: {paymentStatus: 'unpaid', fulfillmentStatus: 'pending'},
    changes: [['paymentStatus', 'paid'], ['fulfillmentStatus', 'fulfilled'], ['paymentStatus', 'unpaid']],
    canSave: true,
  }, {
    data: {paymentStatus: 'unpaid'},
    changes: [['paymentStatus', 'refunded']],
    canSave: false,
  }].forEach(({data, changes, canSave}) => {
    test('allow saving only changed and valid order', async () => {
      const {order, presentation} = await setupLoadedOrder({order: OrderRecordStub.make(data)})

      changes.forEach(([name, value]) => order.changeField(name, value))

      assert.equal(presentation.get().canSave, canSave)
    })
  })

  ;['id', 'createdDate', 'updatedDate', 'user', 'sum', 'unknown'].forEach((name) => {
    test(`reject change of not editable field: ${name}`, async () => {
      const {order, presentation} = await setupLoadedOrder()
      const initialPresentation = presentation.get()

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
    test(`present error for invalid value: ${name}`, async () => {
      const {order, presentation} = await setupLoadedOrder()

      order.changeField(name, value)

      assert.deepEqual(presentation.get().fieldErrors, {[name]: fieldError})
      assert.equal(presentation.get().order[name], value)
    })
  })

  test('remove field error when value becomes valid', async () => {
    const {order, presentation} = await setupLoadedOrder()

    order.changeField('paymentStatus', 'refunded')
    order.changeField('paymentStatus', 'paid')

    assert.deepEqual(presentation.get().fieldErrors, {})
  })

  test('keep errors of other fields', async () => {
    const {order, presentation} = await setupLoadedOrder({order: OrderRecordStub.make({shippingAddress: 'address'})})

    order.changeField('paymentStatus', 'refunded')
    order.changeField('shippingAddress', '')
    order.changeField('paymentStatus', 'paid')

    assert.deepEqual(Object.keys(presentation.get().fieldErrors), ['shippingAddress'])
  })

  test('reject change, when order is not loaded', () => {
    const {order} = setupOrder()

    assertCoreError(() => order.changeField('paymentStatus', 'paid'), {
      type: InputError,
      message: 'Order is not editable',
      code: 'order-not-editable',
    })
  })

  test('reject change, while order is loading', async () => {
    const {order, orderStore, userStore} = setupOrder()
    orderStore.getOrder.defer()
    userStore.getUser.defer()
    const rendering = order.render('orderId')

    assertCoreError(() => order.changeField('paymentStatus', 'paid'), {
      type: InputError,
      message: 'Order is not editable',
      code: 'order-not-editable',
    })
    await orderStore.getOrder.resolve(0, OrderRecordStub.make())
    await userStore.getUser.resolve(0, UserRecordStub.make())
    await rendering
  })
})
