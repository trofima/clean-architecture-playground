import {isString} from '../../validation/validation.js'
import {validateRecord} from './data-store.js'

export const UserRecord = {
  validate: (record) => validateRecord('user', record, {
    id: isString,
    name: isString,
    billingAddress: isString,
  }),
}
