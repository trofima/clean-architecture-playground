import {assert} from 'chai'
import {InputError} from '../errors/input-error.js'
import {assertCoreError} from '../errors/test-fixtures.js'
import {OrderPresentation} from './order-presentation.js'
import {OrderPresentationStub} from './test-fixtures.js'
import {OrderRecordStub, UserRecordStub} from '../dependencies/data-store/test-fixtures.js'

suite('order presentation', () => {
  suite('make', () => {
    test('make initial presentation', () => {
      assert.deepEqual(OrderPresentation.make(), {
        data: undefined,
        originalData: undefined,
        loading: false,
        error: undefined,
        hasChanges: false,
        fieldErrors: {},
      })
    })

    test('use data as original data by default', () => {
      const presentation = OrderPresentation.make({data: {paymentStatus: 'paid'}})
      assert.deepEqual(presentation.originalData, {paymentStatus: 'paid'})
      assert.notStrictEqual(presentation.originalData, presentation.data)
      assert.isFalse(presentation.hasChanges)
    })

    test('have changes, when data differs from original data', () => {
      const presentation = OrderPresentation.make({
        data: {paymentStatus: 'paid'},
        originalData: {paymentStatus: 'unpaid'},
      })
      assert.isTrue(presentation.hasChanges)
    })

    test('have changes, when nested data differs from original data', () => {
      const presentation = OrderPresentation.make({
        data: {user: {name: 'new name'}},
        originalData: {user: {name: 'old name'}},
      })
      assert.isTrue(presentation.hasChanges)
    })

    test('support empty values in data', () => {
      const presentation = OrderPresentation.make({data: {shippingAddress: null}})
      assert.isFalse(presentation.hasChanges)
    })
  })

  suite('set loaded', () => {
    test('present order with its user as data and original data', () => {
      const order = OrderRecordStub.make()
      const user = UserRecordStub.make()
      const presentation = OrderPresentation.setLoaded(OrderPresentation.make(), {order, user})
      assert.deepEqual(presentation.data, {...order, user})
      assert.deepEqual(presentation.originalData, {...order, user})
      assert.notStrictEqual(presentation.originalData, presentation.data)
    })

    test('stop loading', () => {
      const presentation = OrderPresentation.setLoaded(OrderPresentation.make({loading: true}), {
        order: OrderRecordStub.make(),
        user: UserRecordStub.make(),
      })
      assert.isFalse(presentation.loading)
    })

    test('reset field errors', () => {
      const withErrors = OrderPresentation.updateField(OrderPresentationStub.makeLoaded(), {name: 'paymentStatus', value: 'refunded'})
      const presentation = OrderPresentation.setLoaded(withErrors, {
        order: OrderRecordStub.make(),
        user: UserRecordStub.make(),
      })
      assert.deepEqual(presentation.fieldErrors, {})
    })

    test('reset changes', () => {
      const withChanges = OrderPresentation.updateField(
        OrderPresentationStub.makeLoaded({order: {paymentStatus: 'unpaid'}}),
        {name: 'paymentStatus', value: 'paid'},
      )
      const presentation = OrderPresentation.setLoaded(withChanges, {
        order: OrderRecordStub.make(),
        user: UserRecordStub.make(),
      })
      assert.isFalse(presentation.hasChanges)
    })
  })

  suite('set loading', () => {
    test('set loading state', () => {
      assert.isTrue(OrderPresentation.setLoading(OrderPresentation.make(), true).loading)
      assert.isFalse(OrderPresentation.setLoading(OrderPresentation.make({loading: true}), false).loading)
    })
  })

  suite('is saving', () => {
    test('false for loaded order', () => {
      assert.isFalse(OrderPresentation.isSaving(OrderPresentationStub.makeLoaded()))
    })

    test('true while loaded order is loading', () => {
      assert.isTrue(OrderPresentation.isSaving(OrderPresentation.setLoading(OrderPresentationStub.makeLoaded(), true)))
    })

    test('false while order is being rendered', () => {
      assert.isFalse(OrderPresentation.isSaving(OrderPresentation.make({loading: true})))
    })
  })

  suite('set failed', () => {
    test('present error and stop loading', () => {
      const presentation = OrderPresentation.setFailed(
        OrderPresentation.make({loading: true}),
        {message: 'Oj vej', code: 'code', stack: 'stack'},
      )
      assert.deepEqual(presentation.error, {message: 'Oj vej', code: 'code'})
      assert.isFalse(presentation.loading)
    })
  })

  suite('has changes', () => {
    test('false for loaded order', () => {
      assert.isFalse(OrderPresentation.hasChanges(OrderPresentationStub.makeLoaded()))
    })

    test('true after field change', () => {
      const presentation = OrderPresentation.updateField(
        OrderPresentationStub.makeLoaded({order: {paymentStatus: 'unpaid'}}),
        {name: 'paymentStatus', value: 'paid'},
      )
      assert.isTrue(OrderPresentation.hasChanges(presentation))
    })

    test('false before order is loaded', () => {
      assert.isFalse(OrderPresentation.hasChanges(OrderPresentation.make()))
    })
  })

  suite('has field errors', () => {
    test('false without field errors', () => {
      assert.isFalse(OrderPresentation.hasFieldErrors(OrderPresentation.make()))
    })

    test('true with field errors', () => {
      const presentation = OrderPresentation.updateField(OrderPresentationStub.makeLoaded(), {name: 'shippingAddress', value: ''})
      assert.isTrue(OrderPresentation.hasFieldErrors(presentation))
    })
  })

  suite('is editable', () => {
    test('false before order is loaded', () => {
      assert.isFalse(OrderPresentation.isEditable(OrderPresentation.make()))
      assert.isFalse(OrderPresentation.isEditable(OrderPresentation.make({loading: true})))
    })

    test('true when order is loaded', () => {
      assert.isTrue(OrderPresentation.isEditable(OrderPresentationStub.makeLoaded()))
    })

    test('false while order is being saved', () => {
      assert.isFalse(OrderPresentation.isEditable(OrderPresentation.setLoading(OrderPresentationStub.makeLoaded(), true)))
    })

    test('false when loading failed', () => {
      const failed = OrderPresentation.setFailed(OrderPresentation.make({loading: true}), {message: 'Oj vej'})
      assert.isFalse(OrderPresentation.isEditable(failed))
    })
  })

  suite('to order record', () => {
    test('return loaded order record', () => {
      const order = OrderRecordStub.make({id: 'orderId', user: 'userId'})
      const presentation = OrderPresentationStub.makeLoaded({order, user: {id: 'userId'}})
      assert.deepEqual(OrderPresentation.toOrderRecord(presentation), order)
    })

    test('include changed fields', () => {
      const order = OrderRecordStub.make({paymentStatus: 'unpaid', shippingAddress: 'old address'})
      const presentation = [
        {name: 'paymentStatus', value: 'paid'},
        {name: 'shippingAddress', value: 'new address'},
      ].reduce(OrderPresentation.updateField, OrderPresentationStub.makeLoaded({order}))
      assert.deepEqual(
        OrderPresentation.toOrderRecord(presentation),
        {...order, paymentStatus: 'paid', shippingAddress: 'new address'},
      )
    })

    test('reference user by id', () => {
      const presentation = OrderPresentationStub.makeLoaded({user: {id: 'anotherUserId'}})
      assert.equal(OrderPresentation.toOrderRecord(presentation).user, 'anotherUserId')
    })
  })

  suite('update field', () => {
    test('update field value', () => {
      const presentation = OrderPresentationStub.makeLoaded({order: {paymentStatus: 'unpaid'}})
      const updated = OrderPresentation.updateField(presentation, {name: 'paymentStatus', value: 'paid'})
      assert.deepEqual(updated.data, {...presentation.data, paymentStatus: 'paid'})
    })

    test('keep original data', () => {
      const presentation = OrderPresentationStub.makeLoaded({order: {paymentStatus: 'unpaid'}})
      const updated = OrderPresentation.updateField(presentation, {name: 'paymentStatus', value: 'paid'})
      assert.deepEqual(updated.originalData, presentation.originalData)
    })

    test('determine changes against original data', () => {
      const initial = OrderPresentationStub.makeLoaded({order: {paymentStatus: 'unpaid'}})
      const changed = OrderPresentation.updateField(initial, {name: 'paymentStatus', value: 'paid'})
      const reverted = OrderPresentation.updateField(changed, {name: 'paymentStatus', value: 'unpaid'})
      assert.isTrue(changed.hasChanges)
      assert.isFalse(reverted.hasChanges)
    })

    ;[
      ['paymentStatus', 'paid'], ['paymentStatus', 'unpaid'],
      ['fulfillmentStatus', 'pending'], ['fulfillmentStatus', 'fulfilled'],
      ['shippingAddress', 'address'],
    ].forEach(([name, value]) => {
      test(`accept valid value: ${name} = ${value}`, () => {
        const presentation = OrderPresentation.updateField(OrderPresentationStub.makeLoaded(), {name, value})
        assert.deepEqual(presentation.fieldErrors, {})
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
        const presentation = OrderPresentation.updateField(OrderPresentationStub.makeLoaded(), {name, value})
        assert.deepEqual(presentation.fieldErrors, {[name]: fieldError})
        assert.equal(presentation.data[name], value)
      })
    })

    test('keep errors of other fields', () => {
      const withErrors = [
        {name: 'paymentStatus', value: 'refunded'},
        {name: 'shippingAddress', value: ''},
        {name: 'paymentStatus', value: 'paid'},
      ].reduce(OrderPresentation.updateField, OrderPresentationStub.makeLoaded())
      assert.deepEqual(Object.keys(withErrors.fieldErrors), ['shippingAddress'])
    })

    ;['id', 'createdDate', 'updatedDate', 'user', 'sum', 'unknown'].forEach((name) => {
      test(`reject not editable field: ${name}`, () => {
        assertCoreError(() => OrderPresentation.updateField(OrderPresentationStub.makeLoaded(), {name, value: 'value'}), {
          type: InputError,
          message: `Order field "${name}" is not editable`,
          code: 'field-not-editable',
        })
      })
    })

    ;[
      ['not loaded', () => OrderPresentation.make()],
      ['loading', () => OrderPresentation.make({loading: true})],
      ['saving', () => OrderPresentation.setLoading(OrderPresentationStub.makeLoaded(), true)],
    ].forEach(([state, makePresentation]) => {
      test(`reject update of ${state} order`, () => {
        assertCoreError(
          () => OrderPresentation.updateField(makePresentation(), {name: 'paymentStatus', value: 'paid'}),
          {type: InputError, message: 'Order is not editable', code: 'order-not-editable'},
        )
      })
    })
  })
})
