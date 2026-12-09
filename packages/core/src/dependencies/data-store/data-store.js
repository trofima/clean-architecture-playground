import {findInvalidFields, findViolatedConstraints, isObject, pickFields} from '../../validation/validation.js'
import {CoreError} from '../../errors/core-error.js'

export class DataStoreError extends CoreError {}

export const validateRecord = (name, record, shape, constraints = {}) => {
  if (!isObject(record)) throw makeInvalidRecordError(name, 'is not an object')

  const invalidFields = findInvalidFields(record, shape)
  if (invalidFields.length) throw makeInvalidRecordError(name, `has invalid fields: ${invalidFields.join(', ')}`)

  const violatedConstraints = findViolatedConstraints(record, constraints)
  if (violatedConstraints.length) throw makeInvalidRecordError(name, violatedConstraints.join(', '))

  return pickFields(record, shape)
}

export const validateRecordList = (name, records, validate) => {
  if (!Array.isArray(records))
    throw new DataStoreError(`Invalid ${name} records: is not a list`, {code: 'invalid-record'})
  return records.map(validate)
}

const makeInvalidRecordError = (name, reason) =>
  new DataStoreError(`Invalid ${name} record: ${reason}`, {code: 'invalid-record'})
