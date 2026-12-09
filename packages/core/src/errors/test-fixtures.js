import {assert} from 'chai'
import {CoreError} from './core-error.js'

export const catchError = (fn) => {
  try {
    fn()
  } catch (error) {
    return error
  }
}

export const assertCoreError = (fn, {type = CoreError, message, code, context = ''}) => {
  const error = catchError(fn)
  const prefix = context ? `${context}: ` : ''
  assert.instanceOf(error, type, `${prefix}expected ${type.name} to be thrown`)
  assert.equal(error.message, message, `${prefix}message`)
  assert.equal(error.code, code, `${prefix}code`)
}
