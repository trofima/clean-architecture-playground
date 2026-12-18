import {assert} from 'chai'
import {DomainError} from './domain-error.js'

export const assertInvalidRecord = (make, record, message) => {
  const error = catchError(() => make(record))
  const context = `for ${JSON.stringify(record)}`
  assert.instanceOf(error, DomainError, `${context}: expected DomainError to be thrown`)
  assert.equal(error.message, message, `${context}: message`)
  assert.equal(error.code, 'invalid-record', `${context}: code`)
}

export const catchError = (fn) => {
  try {
    fn()
  } catch (error) {
    return error
  }
}
