import {assert} from 'chai'
import {DataStoreError} from './data-store.js'
import {OrderRecord} from './order-record.js'
import {OrderRecordStub} from './test-fixtures.js'

suite('order record', () => {
  test('return valid record', () => {
    const record = OrderRecordStub.make()
    assert.deepEqual(OrderRecord.validate(record), record)
  })

  test('keep only known fields', () => {
    const record = OrderRecordStub.make()
    assert.deepEqual(OrderRecord.validate({...record, unknown: 'field'}), record)
  })

  test('reject not an object', () => {
    for (const value of [undefined, null, 'order', 1])
      assertInvalid(value, 'Invalid order record: is not an object')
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
      shippingAddress: [undefined, null],
    }

    for (const [field, values] of Object.entries(invalidFields))
      for (const value of values)
        assertInvalid({...OrderRecordStub.make(), [field]: value}, `Invalid order record: has invalid fields: ${field}`)
  })

  test('list all invalid fields', () => {
    assertInvalid(
      {...OrderRecordStub.make(), id: 1, sum: -1},
      'Invalid order record: has invalid fields: id, sum',
    )
  })
})

const assertInvalid = (record, message) => {
  const error = catchError(() => OrderRecord.validate(record))
  assert.instanceOf(error, DataStoreError, `for ${JSON.stringify(record)}`)
  assert.equal(error.message, message)
  assert.equal(error.code, 'invalid-record')
}

const catchError = (fn) => {
  try {
    fn()
  } catch (error) {
    return error
  }
}
