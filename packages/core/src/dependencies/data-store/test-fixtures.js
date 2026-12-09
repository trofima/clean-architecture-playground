import {AsyncFunctionSpy} from '@borshch/utilities'
import {assert} from 'chai'
import {DataStoreError} from './data-store.js'

export class DataStoreMock {
  get = new AsyncFunctionSpy()
  set = new AsyncFunctionSpy()
  remove = new AsyncFunctionSpy()
}

export const OrderRecordStub = {
  make: ({
    id = 'orderId',
    createdDate = '2024-01-01T00:00:00.000Z',
    updatedDate = '2024-01-01T00:00:00.000Z',
    user = 'userId',
    sum = 0,
    paymentStatus = 'unpaid',
    fulfillmentStatus = 'pending',
    shippingAddress = '',
  } = {}) => ({id, createdDate, updatedDate, user, sum, paymentStatus, fulfillmentStatus, shippingAddress}),

  makeMany: (count) => Array(count).fill(undefined).map(() => OrderRecordStub.make()),
}

export const UserRecordStub = {
  make: ({id = 'userId', name = 'User Name', billingAddress = ''} = {}) => ({id, name, billingAddress}),
}

export const OrderPageStub = {
  make: ({list = [], total = list.length} = {}) => ({list, total}),
}

export const assertInvalidRecord = (validate, record, message) => {
  const error = catchError(() => validate(record))
  assert.instanceOf(error, DataStoreError, `for ${JSON.stringify(record)}`)
  assert.equal(error.message, message)
  assert.equal(error.code, 'invalid-record')
}

const catchError = (fn) => {
  try {
    fn()
  } catch (error) {
    return error
  }
}
