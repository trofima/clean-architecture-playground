import {findInvalidFields, isObject, pickFields} from '../../validation/validation.js'

export class DataStoreError extends Error {
  constructor(message, {code, cause}) {
    super(message, {cause})
    this.code = code
  }
}

export const validateRecord = (name, record, shape) => {
  if (!isObject(record)) throw makeInvalidRecordError(name, 'is not an object')

  const invalidFields = findInvalidFields(record, shape)
  if (invalidFields.length) throw makeInvalidRecordError(name, `has invalid fields: ${invalidFields.join(', ')}`)

  return pickFields(record, shape)
}

const makeInvalidRecordError = (name, reason) =>
  new DataStoreError(`Invalid ${name} record: ${reason}`, {code: 'invalid-record'})
