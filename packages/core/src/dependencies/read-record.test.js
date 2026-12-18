import {assert} from 'chai'
import {DomainError, OrderRecord} from '@clean-architecture-playground/domain'
import {OrderRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {readRecord} from './read-record.js'
import {OrderStoreError} from './order-store/order-store.js'
import {catchError} from '../errors/test-fixtures.js'

suite('read record', () => {
  test('return the record made from data', () => {
    const record = OrderRecordStub.make()
    assert.deepEqual(readRecord(OrderRecord.make, {...record, unknown: 'field'}, OrderStoreError), record)
  })

  test('turn a broken record rule into a store error', () => {
    const error = catchError(() => readRecord(OrderRecord.make, OrderRecordStub.makeCorrupted({sum: -1}), OrderStoreError))
    assert.instanceOf(error, OrderStoreError)
    assert.equal(error.message, 'Invalid order record: has invalid fields: sum')
    assert.equal(error.code, 'invalid-record')
    assert.instanceOf(error.cause, DomainError)
  })

  test('pass other errors through', () => {
    const failure = new Error('Oj vej')
    const error = catchError(() => readRecord(() => { throw failure }, {}, OrderStoreError))
    assert.strictEqual(error, failure)
  })
})
