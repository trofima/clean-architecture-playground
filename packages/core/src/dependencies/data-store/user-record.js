import {isString} from '../../validation/validation.js'
import {makeRecord, makeRecordList} from './data-store.js'

export const UserRecord = {
  make: (record) => makeRecord('user', record, {
    id: isString,
    name: isString,
    billingAddress: isString,
  }),

  makeList: (records) => makeRecordList('user', records, UserRecord.make),
}
