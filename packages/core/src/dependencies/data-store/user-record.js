import {isString} from '../../validation/validation.js'
import {validateRecord, validateRecordList} from './data-store.js'

export const UserRecord = {
  validate: (record) => validateRecord('user', record, {
    id: isString,
    name: isString,
    billingAddress: isString,
  }),

  validateList: (records) => validateRecordList('user', records, UserRecord.validate),
}
