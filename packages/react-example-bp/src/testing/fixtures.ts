import type {Order, OrderDto, User} from '@/orders/data-access/order'

export const makeUser = (overrides: Partial<User> = {}): User => ({
  id: '1',
  name: 'Alice Smith',
  billingAddress: '100 Billing Ave',
  ...overrides,
})

export const makeOrderDto = (overrides: Partial<OrderDto> = {}): OrderDto => ({
  id: '1',
  createdDate: '2024-01-01T10:30:00.000Z',
  updatedDate: '2024-01-02T12:45:00.000Z',
  user: '1',
  sum: 120.5,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  shippingAddress: '200 Shipping St',
  ...overrides,
})

export const makeOrder = ({user = makeUser(), ...overrides}: Partial<Order> = {}): Order => {
  const {user: _userId, ...order} = makeOrderDto(overrides)
  return {...order, user}
}

// Orders "1", "2", … of users "1" to "3" in turn, each summing 10 times its id
export const makeOrderDtos = (count: number, start = 1) => Array.from({length: count}, (_, index) => {
  const id = start + index
  return makeOrderDto({id: String(id), user: String((id - 1) % 3 + 1), sum: 10 * id})
})

export const users: User[] = [
  makeUser({id: '1', name: 'Alice Smith', billingAddress: '100 Billing Ave'}),
  makeUser({id: '2', name: 'Bob Jones', billingAddress: '200 Billing Ave'}),
  makeUser({id: '3', name: 'Carol White', billingAddress: '300 Billing Ave'}),
]

export interface Deferred<T> {
  promise: Promise<T>
  resolve: (value: T) => void
}

export const createDeferred = <T = void>(): Deferred<T> => {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((res) => {
    resolve = res
  })
  return {promise, resolve}
}
