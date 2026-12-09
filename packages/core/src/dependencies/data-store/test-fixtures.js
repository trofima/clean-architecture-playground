import {AsyncFunctionSpy} from '@borshch/utilities'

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
