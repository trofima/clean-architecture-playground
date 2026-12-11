import {AsyncFunctionSpy} from '@borshch/utilities'
import {assertCoreError} from '../../errors/test-fixtures.js'
import {DataStoreError} from './data-store.js'
import {OrderRecord} from './order-record.js'
import {UserRecord} from './user-record.js'
import {OrderPage} from './order-page.js'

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
  } = {}) => OrderRecord.make({id, createdDate, updatedDate, user, sum, paymentStatus, fulfillmentStatus, shippingAddress}),

  makeMany: (count) => Array(count).fill(undefined).map(() => OrderRecordStub.make()),

  makeCorrupted: (record = {}) => ({...OrderRecordStub.make(), ...record}),
}

export const UserRecordStub = {
  make: ({id = 'userId', name = 'User Name', billingAddress = ''} = {}) => UserRecord.make({id, name, billingAddress}),

  makeCorrupted: (record = {}) => ({...UserRecordStub.make(), ...record}),
}

export const OrderPageStub = {
  make: ({list = [], total = list.length} = {}) => OrderPage.make({list, total}),

  makeCorrupted: (page = {}) => ({list: [], total: page.list?.length ?? 0, ...page}),
}

export const assertInvalidRecord = (make, record, message) => assertCoreError(() => make(record), {
  type: DataStoreError,
  message,
  code: 'invalid-record',
  context: `for ${JSON.stringify(record)}`,
})
