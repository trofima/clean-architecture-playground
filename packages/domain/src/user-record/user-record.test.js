import {assert} from 'chai'
import {UserRecord} from './user-record.js'
import {UserRecordStub} from './test-fixtures.js'
import {assertInvalidRecord} from '../errors/test-fixtures.js'

suite('user record', () => {
  suite('make', () => {
    test('return valid record', () => {
      const record = UserRecordStub.make()
      assert.deepEqual(UserRecord.make(record), record)
    })

    test('keep only known fields', () => {
      const record = UserRecordStub.make()
      assert.deepEqual(UserRecord.make({...record, unknown: 'field'}), record)
    })

    test('reject not an object', () => {
      for (const value of [undefined, null, 'user', 1])
        assertInvalidRecord(UserRecord.make, value, 'Invalid user record: is not an object')
    })

    test('reject invalid fields', () => {
      const invalidFields = {
        id: [undefined, 1],
        name: [undefined, null],
        billingAddress: [undefined, {}],
      }

      for (const [field, values] of Object.entries(invalidFields))
        for (const value of values)
          assertInvalidRecord(
            UserRecord.make,
            UserRecordStub.makeCorrupted({[field]: value}),
            `Invalid user record: has invalid fields: ${field}`,
          )
    })
  })

  suite('make list', () => {
    test('return valid records', () => {
      const records = [UserRecordStub.make({id: '1'}), UserRecordStub.make({id: '2'})]
      assert.deepEqual(UserRecord.makeList(records), records)
    })

    test('return empty list', () => {
      assert.deepEqual(UserRecord.makeList([]), [])
    })

    test('reject not a list', () => {
      for (const value of [undefined, null, {}, UserRecordStub.make()])
        assertInvalidRecord(UserRecord.makeList, value, 'Invalid user records: is not a list')
    })

    test('reject invalid record in list', () => {
      assertInvalidRecord(
        UserRecord.makeList,
        [UserRecordStub.make(), UserRecordStub.makeCorrupted({name: null})],
        'Invalid user record: has invalid fields: name',
      )
    })
  })
})
