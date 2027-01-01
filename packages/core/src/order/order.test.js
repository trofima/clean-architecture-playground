import {assert} from 'chai'
import {OrderRecordStub, UserRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {InputError} from '../errors/input-error.js'
import {assertCoreError} from '../errors/test-fixtures.js'
import {Order} from './order.js'
import {OrderStub} from './test-fixtures.js'

suite('order', () => {
  suite('make', () => {
    test('make initial order', () => {
      assert.deepEqual(Order.make(), {
        data: undefined,
        originalData: undefined,
        busy: false,
        error: undefined,
        fieldErrors: {},
      })
    })

    test('use copy of data as original data by default', () => {
      const order = Order.make({data: {paymentStatus: 'paid'}})
      assert.deepEqual(order.originalData, {paymentStatus: 'paid'})
      assert.notStrictEqual(order.originalData, order.data)
    })
  })

  suite('set loaded', () => {
    test('replace loading order with loaded one', () => {
      const orderRecord = OrderRecordStub.make()
      const userRecord = UserRecordStub.make()

      const order = Order.setLoaded(OrderStub.make({busy: true}), {orderRecord, userRecord})

      const data = {...orderRecord, user: userRecord}
      assert.deepEqual(order, {data, originalData: data, busy: false, error: undefined, fieldErrors: {}})
      assert.notStrictEqual(order.originalData, order.data)
    })

    test('discard changes and field errors of previous order', () => {
      const orderRecord = OrderRecordStub.make()
      const userRecord = UserRecordStub.make()
      const previous = OrderStub.make({
        data: {paymentStatus: 'refunded'},
        originalData: {paymentStatus: 'unpaid'},
        fieldErrors: {paymentStatus: {code: 'not-allowed-value', message: 'Payment status must be one of: paid, unpaid'}},
      })

      const order = Order.setLoaded(previous, {orderRecord, userRecord})

      const data = {...orderRecord, user: userRecord}
      assert.deepEqual(order, {data, originalData: data, busy: false, error: undefined, fieldErrors: {}})
    })
  })

  suite('set saving', () => {
    test('make editing order busy', () => {
      const order = Order.setSaving(OrderStub.make({data: {paymentStatus: 'paid'}, originalData: {paymentStatus: 'unpaid'}}))
      assert.deepEqual(order, {
        data: {paymentStatus: 'paid'}, originalData: {paymentStatus: 'unpaid'}, busy: true, error: undefined, fieldErrors: {},
      })
    })
  })

  suite('set save failed', () => {
    test('make saving order not busy, keeping its changes', () => {
      const saving = OrderStub.make({data: {paymentStatus: 'paid'}, originalData: {paymentStatus: 'unpaid'}, busy: true})
      assert.deepEqual(
        Order.setSaveFailed(saving),
        OrderStub.make({data: {paymentStatus: 'paid'}, originalData: {paymentStatus: 'unpaid'}}),
      )
    })
  })

  suite('set saved', () => {
    test('take saved record as data and original data, staying busy', () => {
      const saving = OrderStub.make({
        data: OrderStub.makeData({order: {paymentStatus: 'paid'}}),
        originalData: OrderStub.makeData({order: {paymentStatus: 'unpaid'}}),
        busy: true,
      })
      const orderRecord = OrderRecordStub.make({paymentStatus: 'paid', updatedDate: '2024-02-02T00:00:00.000Z'})

      const order = Order.setSaved(saving, orderRecord)

      const data = {...orderRecord, user: saving.data.user}
      assert.deepEqual(order, {data, originalData: data, busy: true, error: undefined, fieldErrors: {}})
      assert.notStrictEqual(order.originalData, order.data)
    })
  })

  suite('set close failed', () => {
    test('make saved order not busy', () => {
      const saved = OrderStub.make({data: {paymentStatus: 'paid'}, busy: true})
      assert.deepEqual(Order.setCloseFailed(saved), {
        data: {paymentStatus: 'paid'}, originalData: {paymentStatus: 'paid'}, busy: false, error: undefined, fieldErrors: {},
      })
    })
  })

  suite('discard changes', () => {
    test('restore original data and drop field errors', () => {
      const order = Order.discardChanges(OrderStub.make({
        data: {paymentStatus: 'refunded', shippingAddress: ''},
        originalData: {paymentStatus: 'unpaid', shippingAddress: 'address'},
        fieldErrors: {paymentStatus: {code: 'not-allowed-value', message: 'Payment status must be one of: paid, unpaid'}},
      }))
      assert.deepEqual(order, {
        data: {paymentStatus: 'unpaid', shippingAddress: 'address'},
        originalData: {paymentStatus: 'unpaid', shippingAddress: 'address'},
        busy: false,
        error: undefined,
        fieldErrors: {},
      })
      assert.notStrictEqual(order.originalData, order.data)
    })
  })

  suite('set failed', () => {
    test('keep only error message and code, and stop being busy', () => {
      const order = Order.setFailed(OrderStub.make({busy: true}), {message: 'Oj vej', code: 'code', stack: 'stack'})
      assert.deepEqual(order, {
        data: undefined, originalData: undefined, busy: false, error: {message: 'Oj vej', code: 'code'}, fieldErrors: {},
      })
    })
  })

  suite('is loading', () => {
    test('true while order is being rendered', () => {
      assert.isTrue(Order.isLoading(OrderStub.make({busy: true})))
    })

    test('false before rendering, for loaded order and while saving', () => {
      assert.isFalse(Order.isLoading(OrderStub.make()))
      assert.isFalse(Order.isLoading(OrderStub.makeLoaded()))
      assert.isFalse(Order.isLoading(OrderStub.make({data: OrderStub.makeData(), busy: true})))
    })
  })

  suite('is failed', () => {
    test('true when loading failed', () => {
      assert.isTrue(Order.isFailed(OrderStub.make({error: {message: 'Oj vej'}})))
    })

    test('false before rendering and for loaded order', () => {
      assert.isFalse(Order.isFailed(OrderStub.make()))
      assert.isFalse(Order.isFailed(OrderStub.makeLoaded()))
    })
  })

  suite('is saving', () => {
    test('true while loaded order is busy', () => {
      assert.isTrue(Order.isSaving(OrderStub.make({data: OrderStub.makeData(), busy: true})))
    })

    test('false for loaded order and while order is being rendered', () => {
      assert.isFalse(Order.isSaving(OrderStub.makeLoaded()))
      assert.isFalse(Order.isSaving(OrderStub.make({busy: true})))
    })
  })

  suite('is editable', () => {
    test('true when order is loaded', () => {
      assert.isTrue(Order.isEditable(OrderStub.makeLoaded()))
    })

    test('false before order is loaded, while loading, when failed and while saving', () => {
      assert.isFalse(Order.isEditable(OrderStub.make()))
      assert.isFalse(Order.isEditable(OrderStub.make({busy: true})))
      assert.isFalse(Order.isEditable(OrderStub.make({error: {message: 'Oj vej'}})))
      assert.isFalse(Order.isEditable(OrderStub.make({data: OrderStub.makeData(), busy: true})))
    })
  })

  suite('has changes', () => {
    test('true, when data differs from original data', () => {
      assert.isTrue(Order.hasChanges(OrderStub.make({data: {paymentStatus: 'paid'}, originalData: {paymentStatus: 'unpaid'}})))
    })

    test('true, when nested data differs from original data', () => {
      const order = OrderStub.make({data: {user: {name: 'new name'}}, originalData: {user: {name: 'old name'}}})
      assert.isTrue(Order.hasChanges(order))
    })

    test('detect changes after a shared nested object', () => {
      const user = {name: 'Alice'}
      const data = {user, shippingAddress: 'New'}
      const originalData = {user, shippingAddress: 'Original'}
      assert.isTrue(Order.hasChanges(OrderStub.make({data, originalData})))
    })

    test('false for distinct nested objects with equal values', () => {
      const order = OrderStub.make({data: {user: {name: 'Alice'}}, originalData: {user: {name: 'Alice'}}})
      assert.isFalse(Order.hasChanges(order))
    })

    test('false, when data equals original data', () => {
      assert.isFalse(Order.hasChanges(OrderStub.makeLoaded()))
    })

    test('support empty values in data', () => {
      assert.isFalse(Order.hasChanges(OrderStub.make({data: {shippingAddress: null}})))
    })

    test('false before order is loaded', () => {
      assert.isFalse(Order.hasChanges(OrderStub.make()))
    })
  })

  suite('has field errors', () => {
    test('false without field errors', () => {
      assert.isFalse(Order.hasFieldErrors(OrderStub.makeLoaded()))
    })

    test('true with field errors', () => {
      const order = OrderStub.make({
        data: {shippingAddress: ''},
        fieldErrors: {shippingAddress: {code: 'required', message: 'Shipping address is required'}},
      })
      assert.isTrue(Order.hasFieldErrors(order))
    })
  })

  suite('get edit state', () => {
    test('allow saving once a changed address becomes valid', () => {
      const order = OrderStub.make({data: {shippingAddress: 'Original'}})
      const invalid = Order.updateField(order, {name: 'shippingAddress', value: ''})
      assert.deepEqual(Order.getEditState(invalid), {hasChanges: true, canSave: false})

      const valid = Order.updateField(invalid, {name: 'shippingAddress', value: 'New'})
      assert.deepEqual(Order.getEditState(valid), {hasChanges: true, canSave: true})
    })
  })

  suite('can save', () => {
    test('true for changed valid order', () => {
      const order = OrderStub.make({data: {paymentStatus: 'paid'}, originalData: {paymentStatus: 'unpaid'}})
      assert.isTrue(Order.canSave(order))
    })

    test('false for unchanged order', () => {
      assert.isFalse(Order.canSave(OrderStub.make({data: {paymentStatus: 'paid'}})))
    })

    test('false for order with field errors', () => {
      const order = OrderStub.make({
        data: {shippingAddress: ''},
        originalData: {shippingAddress: 'address'},
        fieldErrors: {shippingAddress: {code: 'required', message: 'Shipping address is required'}},
      })
      assert.isFalse(Order.canSave(order))
    })

    test('false while saving', () => {
      const order = OrderStub.make({data: {paymentStatus: 'paid'}, originalData: {paymentStatus: 'unpaid'}, busy: true})
      assert.isFalse(Order.canSave(order))
    })

    test('false before order is loaded', () => {
      assert.isFalse(Order.canSave(OrderStub.make()))
    })
  })

  suite('to order record', () => {
    test('return order data with user referenced by id', () => {
      const orderRecord = OrderRecordStub.make({id: 'orderId', user: 'userId'})
      const order = OrderStub.make({data: {...orderRecord, user: UserRecordStub.make({id: 'userId'})}})
      assert.deepEqual(Order.toOrderRecord(order), orderRecord)
    })

    test('return changed data', () => {
      const orderRecord = OrderRecordStub.make({paymentStatus: 'paid', shippingAddress: 'new address'})
      const order = OrderStub.make({
        data: {...orderRecord, user: UserRecordStub.make({id: orderRecord.user})},
        originalData: {paymentStatus: 'unpaid', shippingAddress: 'old address'},
      })
      assert.deepEqual(Order.toOrderRecord(order), orderRecord)
    })
  })

  suite('update field', () => {
    test('update field value and keep original data', () => {
      const data = OrderStub.makeData({order: {paymentStatus: 'unpaid'}})

      const order = Order.updateField(OrderStub.make({data}), {name: 'paymentStatus', value: 'paid'})

      assert.deepEqual(order, {
        data: {...data, paymentStatus: 'paid'}, originalData: data, busy: false, error: undefined, fieldErrors: {},
      })
    })

    ;[
      ['paymentStatus', 'paid'], ['paymentStatus', 'unpaid'],
      ['fulfillmentStatus', 'pending'], ['fulfillmentStatus', 'fulfilled'],
      ['shippingAddress', 'address'],
    ].forEach(([name, value]) => {
      test(`accept valid value: ${name} = ${value}`, () => {
        const order = Order.updateField(OrderStub.makeLoaded(), {name, value})
        assert.deepEqual(order.fieldErrors, {})
      })
    })

    ;[
      ['paymentStatus', 'refunded', {code: 'not-allowed-value', message: 'Payment status must be one of: paid, unpaid'}],
      ['fulfillmentStatus', 'shipped', {
        code: 'not-allowed-value',
        message: 'Fulfillment status must be one of: pending, fulfilled',
      }],
      ['shippingAddress', '', {code: 'required', message: 'Shipping address is required'}],
      ['shippingAddress', '  ', {code: 'required', message: 'Shipping address is required'}],
      ['shippingAddress', undefined, {code: 'required', message: 'Shipping address is required'}],
    ].forEach(([name, value, fieldError]) => {
      test(`present field error for invalid value: ${name} = ${JSON.stringify(value)}`, () => {
        const order = Order.updateField(OrderStub.makeLoaded(), {name, value})
        assert.deepEqual(order.fieldErrors, {[name]: fieldError})
        assert.equal(order.data[name], value)
      })
    })

    test('remove error of fixed field and keep errors of other fields', () => {
      const shippingAddressError = {code: 'required', message: 'Shipping address is required'}
      const withErrors = OrderStub.make({
        data: {paymentStatus: 'refunded', shippingAddress: ''},
        originalData: {paymentStatus: 'unpaid', shippingAddress: 'address'},
        fieldErrors: {
          paymentStatus: {code: 'not-allowed-value', message: 'Payment status must be one of: paid, unpaid'},
          shippingAddress: shippingAddressError,
        },
      })

      const order = Order.updateField(withErrors, {name: 'paymentStatus', value: 'paid'})

      assert.deepEqual(order.fieldErrors, {shippingAddress: shippingAddressError})
    })

    test('keep errors of other fields, when adding field error', () => {
      const shippingAddressError = {code: 'required', message: 'Shipping address is required'}
      const withError = OrderStub.make({
        data: {paymentStatus: 'unpaid', shippingAddress: ''},
        originalData: {paymentStatus: 'unpaid', shippingAddress: 'address'},
        fieldErrors: {shippingAddress: shippingAddressError},
      })

      const order = Order.updateField(withError, {name: 'paymentStatus', value: 'refunded'})

      assert.deepEqual(order.fieldErrors, {
        shippingAddress: shippingAddressError,
        paymentStatus: {code: 'not-allowed-value', message: 'Payment status must be one of: paid, unpaid'},
      })
    })

    ;['id', 'createdDate', 'updatedDate', 'user', 'sum', 'unknown'].forEach((name) => {
      test(`reject not editable field: ${name}`, () => {
        assertCoreError(() => Order.updateField(OrderStub.makeLoaded(), {name, value: 'value'}), {
          type: InputError,
          message: `Order field "${name}" is not editable`,
          code: 'field-not-editable',
        })
      })
    })

    ;[
      ['not loaded', () => OrderStub.make()],
      ['loading', () => OrderStub.make({busy: true})],
      ['saving', () => OrderStub.make({data: OrderStub.makeData(), busy: true})],
    ].forEach(([state, makeOrder]) => {
      test(`reject update of ${state} order`, () => {
        assertCoreError(
          () => Order.updateField(makeOrder(), {name: 'paymentStatus', value: 'paid'}),
          {type: InputError, message: 'Order is not editable', code: 'order-not-editable'},
        )
      })
    })
  })
})
