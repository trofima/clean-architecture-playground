import {assert} from 'chai'
import {UserRecord} from './user-record.js'
import {UserRecordStub, assertInvalidRecord} from './test-fixtures.js'

suite('user record', () => {
  suite('validate', () => {
    test('return valid record', () => {
      const record = UserRecordStub.make()
      assert.deepEqual(UserRecord.validate(record), record)
    })

    test('keep only known fields', () => {
      const record = UserRecordStub.make()
      assert.deepEqual(UserRecord.validate({...record, unknown: 'field'}), record)
    })

    test('reject not an object', () => {
      for (const value of [undefined, null, 'user', 1, []])
        assertInvalidRecord(UserRecord.validate, value, 'Invalid user record: is not an object')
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
            UserRecord.validate,
            {...UserRecordStub.make(), [field]: value},
            `Invalid user record: has invalid fields: ${field}`,
          )
    })
  })

  suite('validate list', () => {
    test('return valid records', () => {
      const records = [UserRecordStub.make({id: '1'}), UserRecordStub.make({id: '2'})]
      assert.deepEqual(UserRecord.validateList(records), records)
    })

    test('return empty list', () => {
      assert.deepEqual(UserRecord.validateList([]), [])
    })

    test('reject not a list', () => {
      for (const value of [undefined, null, {}, UserRecordStub.make()])
        assertInvalidRecord(UserRecord.validateList, value, 'Invalid user records: is not a list')
    })

    test('reject invalid record in list', () => {
      assertInvalidRecord(
        UserRecord.validateList,
        [UserRecordStub.make(), {...UserRecordStub.make(), name: null}],
        'Invalid user record: has invalid fields: name',
      )
    })
  })
})
