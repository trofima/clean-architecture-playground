import * as v from 'valibot'
import {DomainError} from '../errors/domain-error.js'
import {parseRecord} from '../parse-record.js'

const schema = v.object({
  id: v.string(),
  name: v.string(),
  billingAddress: v.string(),
})

export const UserRecord = {
  make: (record) => parseRecord('user', schema, record),

  makeList: (records) => {
    if (!Array.isArray(records))
      throw new DomainError('Invalid user records: is not a list', {code: 'invalid-record'})
    return records.map(UserRecord.make)
  },
}
