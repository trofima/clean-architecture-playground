import {assert} from 'chai'
import {OrderRecord} from './order-record.js'
import {OrderRecordStub} from './test-fixtures.js'
import {assertInvalidRecord, catchError} from '../errors/test-fixtures.js'

suite('order record', () => {
  suite('make', () => {
    test('return valid record', () => {
      const record = OrderRecordStub.make()
      assert.deepEqual(OrderRecord.make(record), record)
    })

    test('keep only known fields', () => {
      const record = OrderRecordStub.make()
      assert.deepEqual(OrderRecord.make({...record, unknown: 'field'}), record)
    })

    test('reject not an object', () => {
      for (const value of [undefined, null, 'order', 1])
        assertInvalidRecord(OrderRecord.make, value, 'Invalid order record: is not an object')
    })

    test('reject invalid fields', () => {
      const invalidFields = {
        id: [undefined, 1],
        createdDate: [undefined, '2024-12-24', '2024-12-24T30:57:03.444Z'],
        updatedDate: [undefined, 'yesterday'],
        user: [undefined, {id: 'userId'}],
        sum: [undefined, '1', -1, NaN, Infinity],
        paymentStatus: [undefined, 'refunded'],
        fulfillmentStatus: [undefined, 'shipped'],
        shippingAddress: [undefined, null, '', '  '],
      }

      for (const [field, values] of Object.entries(invalidFields))
        for (const value of values)
          assertInvalidRecord(
            OrderRecord.make,
            OrderRecordStub.makeCorrupted({[field]: value}),
            `Invalid order record: has invalid fields: ${field}`,
          )
    })

    test('tell which fields are invalid', () => {
      const error = catchError(() => OrderRecord.make(OrderRecordStub.makeCorrupted({id: 1, sum: -1})))
      assert.deepEqual(error.invalidFields, ['id', 'sum'])
    })

    test('tell no invalid fields, when not an object', () => {
      assert.deepEqual(catchError(() => OrderRecord.make(null)).invalidFields, [])
    })

    test('list all invalid fields', () => {
      assertInvalidRecord(
        OrderRecord.make,
        OrderRecordStub.makeCorrupted({id: 1, sum: -1}),
        'Invalid order record: has invalid fields: id, sum',
      )
    })
  })

  suite('is valid field', () => {
    test('accept valid values', () => {
      const record = OrderRecordStub.make()
      for (const [name, value] of Object.entries(record))
        assert.isTrue(OrderRecord.isValidField(name, value), name)
    })

    test('reject values breaking the rules', () => {
      const invalidValues = [
        ['sum', -1],
        ['paymentStatus', 'refunded'],
        ['fulfillmentStatus', 'shipped'],
        ['shippingAddress', ''],
        ['shippingAddress', '  '],
      ]
      for (const [name, value] of invalidValues)
        assert.isFalse(OrderRecord.isValidField(name, value), `${name}: ${JSON.stringify(value)}`)
    })

    test('reject unknown fields', () => {
      for (const name of ['unknown', 'toString', '__proto__'])
        assert.isFalse(OrderRecord.isValidField(name, 'value'), name)
    })
  })
})
