import {vi, type Mock} from 'vitest'
import {ShopApi} from '../src/api/shop-api.js'
import type {OrderRecord, ShopBackend, User} from '../src/api/types.js'
import type {Services} from '../src/context.js'
import type {Notifier} from '../src/services/notifier.js'
import {OrderEvents} from '../src/services/order-events.js'
import type {OrderNavigation} from '../src/services/router.js'

export const makeOrderRecord = (overrides: Partial<OrderRecord> = {}): OrderRecord => ({
  id: 'orderId',
  createdDate: '2024-01-01T00:00:00.000Z',
  updatedDate: '2024-01-01T00:00:00.000Z',
  user: 'userId',
  sum: 0,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  shippingAddress: 'Shadow Root Rd, 1',
  ...overrides,
})

export const makeOrderRecords = (...ids: string[]) => ids.map((id) => makeOrderRecord({id}))

export const makeUser = (overrides: Partial<User> = {}): User => ({
  id: 'userId',
  name: 'User Name',
  billingAddress: 'Slot St, 2',
  ...overrides,
})

type Mocked<T> = {[Key in keyof T]: T[Key] extends (...args: infer Args) => infer Result ? Mock<(...args: Args) => Result> : T[Key]}

export type FakeBackend = Mocked<ShopBackend>

// The server, answering at once with an empty shop by default
export const makeFakeBackend = (): FakeBackend => ({
  listOrders: vi.fn(async () => ({list: [], total: 0})),
  getOrder: vi.fn(async (id: string) => makeOrderRecord({id})),
  // Saves what it is given, unless told otherwise
  saveOrder: vi.fn(async (order: OrderRecord) => order),
  removeOrder: vi.fn(async () => undefined),
  getUser: vi.fn(async (id: string) => makeUser({id})),
  getUsers: vi.fn(async (ids: string[]) => ids.map((id) => makeUser({id}))),
})

export type FakeServices = Omit<Services, 'navigation' | 'notifier'> & {
  backend: FakeBackend
  navigation: Mocked<OrderNavigation>
  notifier: Mocked<Notifier>
}

export const makeFakeServices = (backend = makeFakeBackend()): FakeServices => ({
  backend,
  api: new ShopApi(backend),
  navigation: {
    openOrder: vi.fn(async () => {}),
    close: vi.fn(async () => {}),
    guardLeave: vi.fn(() => () => {}),
  },
  notifier: {
    showError: vi.fn(async () => {}),
    confirm: vi.fn(async () => true),
  },
  orderEvents: new OrderEvents(),
})

// Makes the next call of a fake wait until the test answers it
export const hold = <Result>(fake: Mock<(...args: never[]) => Promise<Result>>) => {
  const answer = Promise.withResolvers<Result>()
  fake.mockImplementationOnce(() => answer.promise)
  return answer
}

// Lets pending promise callbacks and the resulting renders run
export const settle = () => new Promise((resolve) => setTimeout(resolve))
