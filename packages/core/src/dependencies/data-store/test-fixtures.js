import {AsyncFunctionSpy} from '@borshch/utilities'
import {assertCoreError} from '../../errors/test-fixtures.js'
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

export const assertInvalidRecord = (validate, record, message) => assertCoreError(() => validate(record), {
  type: DataStoreError,
  message,
  code: 'invalid-record',
  context: `for ${JSON.stringify(record)}`,
})
