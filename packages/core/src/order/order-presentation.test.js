import {assert} from 'chai'
import {InputError} from '../errors/input-error.js'
import {assertCoreError} from '../errors/test-fixtures.js'
import {OrderPresentation} from './order-presentation.js'
import {OrderRecordStub, UserRecordStub} from '../dependencies/data-store/test-fixtures.js'

suite('order presentation', () => {
  suite('make', () => {
    test('make initial presentation', () => {
      assert.deepEqual(OrderPresentation.make(), {
        data: {},
        originalData: {},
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
      const presentation = OrderPresentation.setLoaded(OrderPresentation.make({loading: true}), loaded())
      assert.isFalse(presentation.loading)
    })

    test('reset field errors', () => {
      const withErrors = OrderPresentation.updateField(
        OrderPresentation.make({data: {paymentStatus: 'paid'}}),
        {name: 'paymentStatus', value: 'refunded'},
      )
      assert.deepEqual(OrderPresentation.setLoaded(withErrors, loaded()).fieldErrors, {})
    })

    test('reset changes', () => {
      const withChanges = OrderPresentation.updateField(
        OrderPresentation.make({data: {paymentStatus: 'unpaid'}}),
        {name: 'paymentStatus', value: 'paid'},
      )
      assert.isFalse(OrderPresentation.setLoaded(withChanges, loaded()).hasChanges)
    })
  })

  suite('set loading', () => {
    test('set loading state', () => {
      assert.isTrue(OrderPresentation.setLoading(OrderPresentation.make(), true).loading)
      assert.isFalse(OrderPresentation.setLoading(OrderPresentation.make({loading: true}), false).loading)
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

  suite('has field errors', () => {
    test('false without field errors', () => {
      assert.isFalse(OrderPresentation.hasFieldErrors(OrderPresentation.make()))
    })

    test('true with field errors', () => {
      const presentation = OrderPresentation.updateField(
        OrderPresentation.make({data: {shippingAddress: 'address'}}),
        {name: 'shippingAddress', value: ''},
      )
      assert.isTrue(OrderPresentation.hasFieldErrors(presentation))
    })
  })

  suite('update field', () => {
    test('update field value', () => {
      const presentation = OrderPresentation.updateField(
        OrderPresentation.make({data: {paymentStatus: 'unpaid', shippingAddress: 'address'}}),
        {name: 'paymentStatus', value: 'paid'},
      )
      assert.deepEqual(presentation.data, {paymentStatus: 'paid', shippingAddress: 'address'})
    })

    test('keep original data', () => {
      const presentation = OrderPresentation.updateField(
        OrderPresentation.make({data: {paymentStatus: 'unpaid'}}),
        {name: 'paymentStatus', value: 'paid'},
      )
      assert.deepEqual(presentation.originalData, {paymentStatus: 'unpaid'})
    })

    test('determine changes against original data', () => {
      const initial = OrderPresentation.make({data: {paymentStatus: 'unpaid'}})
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
        const presentation = OrderPresentation.updateField(OrderPresentation.make(), {name, value})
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
        const presentation = OrderPresentation.updateField(OrderPresentation.make(), {name, value})
        assert.deepEqual(presentation.fieldErrors, {[name]: fieldError})
        assert.equal(presentation.data[name], value)
      })
    })

    test('keep errors of other fields', () => {
      const withErrors = [
        {name: 'paymentStatus', value: 'refunded'},
        {name: 'shippingAddress', value: ''},
        {name: 'paymentStatus', value: 'paid'},
      ].reduce(OrderPresentation.updateField, OrderPresentation.make())
      assert.deepEqual(Object.keys(withErrors.fieldErrors), ['shippingAddress'])
    })

    ;['id', 'createdDate', 'updatedDate', 'user', 'sum', 'unknown'].forEach((name) => {
      test(`reject not editable field: ${name}`, () => {
        assertCoreError(() => OrderPresentation.updateField(OrderPresentation.make(), {name, value: 'value'}), {
          type: InputError,
          message: `Order field "${name}" is not editable`,
          code: 'field-not-editable',
        })
      })
    })
  })
})

const loaded = () => ({order: OrderRecordStub.make(), user: UserRecordStub.make()})
