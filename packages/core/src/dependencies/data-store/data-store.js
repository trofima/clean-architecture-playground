import {findInvalidFields, findViolatedConstraints, isObject, pickFields} from '../../validation/validation.js'

export class DataStoreError extends Error {
  constructor(message, {code, cause}) {
    super(message, {cause})
    this.code = code
  }
}

export const validateRecord = (name, record, shape, constraints = {}) => {
  if (!isObject(record)) throw makeInvalidRecordError(name, 'is not an object')

  const invalidFields = findInvalidFields(record, shape)
  if (invalidFields.length) throw makeInvalidRecordError(name, `has invalid fields: ${invalidFields.join(', ')}`)

  const violatedConstraints = findViolatedConstraints(record, constraints)
  if (violatedConstraints.length) throw makeInvalidRecordError(name, violatedConstraints.join(', '))

  return pickFields(record, shape)
}

const makeInvalidRecordError = (name, reason) =>
  new DataStoreError(`Invalid ${name} record: ${reason}`, {code: 'invalid-record'})
