import {OrderRecord} from './order-record.js'

export const OrderRecordStub = {
  make: ({
    id = 'orderId',
    createdDate = '2024-01-01T00:00:00.000Z',
    updatedDate = '2024-01-01T00:00:00.000Z',
    user = 'userId',
    sum = 0,
    paymentStatus = 'unpaid',
    fulfillmentStatus = 'pending',
    shippingAddress = 'Shipping Address',
  } = {}) => OrderRecord.make({id, createdDate, updatedDate, user, sum, paymentStatus, fulfillmentStatus, shippingAddress}),

  makeMany: (count) => Array(count).fill(undefined).map(() => OrderRecordStub.make()),

  makeWithIds: (...ids) => ids.map((id) => OrderRecordStub.make({id})),

  makeCorrupted: (record = {}) => ({...OrderRecordStub.make(), ...record}),
}
