import {vi} from 'vitest'
import type {Order, OrderDto, OrderSummary, User} from '@/orders/data-access/order'
import type {OrderListPage, OrdersApiClient} from '@/orders/data-access/orders-api'

export const makeUser = (overrides: Partial<User> = {}): User => ({
  id: 'u1',
  name: 'Alice Smith',
  billingAddress: '100 Billing Ave',
  ...overrides,
})

export const makeOrderDto = (overrides: Partial<OrderDto> = {}): OrderDto => ({
  id: '1',
  createdDate: '2024-01-01T10:30:00.000Z',
  updatedDate: '2024-01-02T12:45:00.000Z',
  user: 'u1',
  sum: 120.5,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  shippingAddress: '200 Shipping St',
  ...overrides,
})

export const makeOrder = (overrides: Partial<Order> = {}): Order => ({
  id: '1',
  createdDate: '2024-01-01T10:30:00.000Z',
  updatedDate: '2024-01-02T12:45:00.000Z',
  sum: 120.5,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  shippingAddress: '200 Shipping St',
  user: makeUser(),
  ...overrides,
})

export const makeOrderSummary = (overrides: Partial<OrderSummary> = {}): OrderSummary => ({
  id: '1',
  createdDate: '2024-01-01T10:30:00.000Z',
  sum: 120.5,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  userName: 'Alice Smith',
  ...overrides,
})

export const makePage = (ids: string[], total = ids.length): OrderListPage => ({
  total,
  list: ids.map((id) => makeOrderSummary({id, userName: `User ${id}`})),
  users: ids.map((id) => makeUser({id: `u${id}`, name: `User ${id}`})),
})

export interface Deferred<T> {
  promise: Promise<T>
  resolve: (value: T) => void
  reject: (reason?: unknown) => void
}

export const createDeferred = <T = void>(): Deferred<T> => {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return {promise, resolve, reject}
}

export interface MockOrdersApi extends OrdersApiClient {
  listOrders: ReturnType<typeof vi.fn<OrdersApiClient['listOrders']>>
  getUser: ReturnType<typeof vi.fn<OrdersApiClient['getUser']>>
  getOrder: ReturnType<typeof vi.fn<OrdersApiClient['getOrder']>>
  saveOrder: ReturnType<typeof vi.fn<OrdersApiClient['saveOrder']>>
  removeOrder: ReturnType<typeof vi.fn<OrdersApiClient['removeOrder']>>
}

export const makeOrdersApi = (overrides: Partial<OrdersApiClient> = {}): MockOrdersApi => ({
  listOrders: vi.fn<OrdersApiClient['listOrders']>(
    overrides.listOrders ?? (async () => ({total: 0, list: [], users: []})),
  ),
  getUser: vi.fn<OrdersApiClient['getUser']>(
    overrides.getUser ?? (async (id) => makeUser({id})),
  ),
  getOrder: vi.fn<OrdersApiClient['getOrder']>(
    overrides.getOrder ?? (async (id) => makeOrder({id})),
  ),
  saveOrder: vi.fn<OrdersApiClient['saveOrder']>(
    overrides.saveOrder ?? (async (order) => order),
  ),
  removeOrder: vi.fn<OrdersApiClient['removeOrder']>(
    overrides.removeOrder ?? (async () => undefined),
  ),
})
