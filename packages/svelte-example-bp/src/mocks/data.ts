import type {OrderRecord, User} from '#lib/api/schemas.ts'

export const makeUser = (user: Partial<User> = {}): User => ({
  id: '1',
  name: 'Punjk Srenjk',
  billingAddress: 'Ukraine, Sevastopol, Kvitucha St, 48',
  ...user,
})

export const makeOrderRecord = (order: Partial<OrderRecord> = {}): OrderRecord => ({
  id: '1',
  createdDate: '2023-11-12T08:12:00.000Z',
  updatedDate: '2023-11-13T09:30:00.000Z',
  user: '1',
  sum: 120.5,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  shippingAddress: 'Ukraine, Kyiv, Khreshchatyk St, 1',
  ...order,
})

// Orders "1", "2", … by users "1" to "3", in turn
export const makeOrderRecords = (count: number, start = 1) => Array.from({length: count}, (_, index) => {
  const id = String(start + index)
  return makeOrderRecord({id, user: String((start + index - 1) % 3 + 1), sum: 10 * (start + index)})
})

export const users = [
  makeUser(),
  makeUser({id: '2', name: 'Chmykh Zhvykh', billingAddress: 'Ukraine, Donetsk, Lisnyi blvd, 1'}),
  makeUser({id: '3', name: 'Mykola Kvitka', billingAddress: 'Ukraine, Lviv, Rynok Sq, 3'}),
]
