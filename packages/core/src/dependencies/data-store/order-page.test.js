import {assert} from 'chai'
import {OrderPage} from './order-page.js'
import {OrderPageStub, OrderRecordStub, assertInvalidRecord} from './test-fixtures.js'

suite('order page', () => {
  test('return valid page', () => {
    const page = OrderPageStub.make({list: OrderRecordStub.makeMany(2), total: 10})
    assert.deepEqual(OrderPage.validate(page), page)
  })

  test('keep only known fields of page and its orders', () => {
    const order = OrderRecordStub.make()
    const page = OrderPageStub.make({list: [{...order, unknown: 'field'}]})
    assert.deepEqual(OrderPage.validate({...page, unknown: 'field'}), OrderPageStub.make({list: [order]}))
  })

  test('reject not an object', () => {
    for (const value of [undefined, null, 'page', 1])
      assertInvalidRecord(OrderPage.validate, value, 'Invalid order page record: is not an object')
  })

  test('reject invalid fields', () => {
    const invalidFields = {
      list: [undefined, {}, 'orders'],
      total: [undefined, '1', -1, 1.5, NaN],
    }

    for (const [field, values] of Object.entries(invalidFields))
      for (const value of values)
        assertInvalidRecord(
          OrderPage.validate,
          {...OrderPageStub.make(), [field]: value},
          `Invalid order page record: has invalid fields: ${field}`,
        )
  })

  test('reject total less than list length', () => {
    assertInvalidRecord(
      OrderPage.validate,
      OrderPageStub.make({list: OrderRecordStub.makeMany(2), total: 1}),
      'Invalid order page record: total is less than list length',
    )
  })

  test('reject invalid order in list', () => {
    assertInvalidRecord(
      OrderPage.validate,
      OrderPageStub.make({list: [OrderRecordStub.make(), {...OrderRecordStub.make(), sum: -1}]}),
      'Invalid order record: has invalid fields: sum',
    )
  })
})
