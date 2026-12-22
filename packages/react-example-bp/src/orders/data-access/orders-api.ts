import * as z from 'zod/mini'
import type {Order, OrderDto, OrderSummary, Page, User} from './order'
import {orderDtoSchema, orderPageSchema, userSchema} from './order-schemas'

// What went wrong talking to the backend, as the user is told: its message, and a code to tell failures apart
export class BackendError extends Error {
  readonly code: string | undefined

  constructor(message: string, {code, cause}: {code?: string, cause?: unknown} = {}) {
    super(message, {cause})
    this.code = code
  }
}

// The request never got an answer: retried by the query client, as the backend may come back
export const isUnreachable = (error: unknown) => error instanceof BackendError && error.code === 'unreachable'

const BASE_URL = '/api'

// Data that breaks the record's rules is named by its top-level fields
const read = <T>(schema: z.ZodMiniType<T>, name: string, data: unknown): T => {
  const result = z.safeParse(schema, data)
  if (result.success) return result.data
  const fields = [...new Set(result.error.issues.flatMap(({path}) => path.length ? [String(path[0])] : []))]
  const reason = fields.length ? `has invalid fields: ${fields.join(', ')}` : 'is not an object'
  throw new BackendError(`Invalid ${name} record: ${reason}`, {code: 'invalid-record'})
}

const readOrderPage = (data: unknown): Page<OrderDto> => {
  const {list, total} = read(orderPageSchema, 'order page', data)
  if (total < list.length)
    throw new BackendError('Invalid order page record: total is less than list length', {code: 'invalid-record'})
  return {list: list.map((order) => read(orderDtoSchema, 'order', order)), total}
}

const readUsers = (data: unknown): User[] => {
  if (!Array.isArray(data)) throw new BackendError('Invalid user records: is not a list', {code: 'invalid-record'})
  return data.map((user) => read(userSchema, 'user', user))
}

const send = async (path: string, init: RequestInit = {}): Promise<unknown> => {
  const response = await fetch(`${BASE_URL}${path}`, init).catch((error: unknown) => {
    // A cancelled request is let through as is
    init.signal?.throwIfAborted()
    throw new BackendError('The backend is unreachable', {code: 'unreachable', cause: error})
  })
  if (!response.ok) throw await toBackendError(response)
  // The backend answers with JSON, except 204 No Content (removing an order), which has no body
  return response.status === 204 ? undefined : response.json()
}

const toBackendError = async (response: Response) => {
  const {message, code} = (await response.json().catch(() => null) ?? {}) as {message?: unknown, code?: unknown}
  return typeof message === 'string'
    ? new BackendError(message, {code: typeof code === 'string' ? code : undefined})
    : new BackendError(`The backend failed with ${response.status} ${response.statusText}`, {code: 'backend-failure'})
}

const toSummary = ({id, createdDate, sum, paymentStatus, fulfillmentStatus, user}: OrderDto, users: User[]): OrderSummary => ({
  id,
  createdDate,
  sum,
  paymentStatus,
  fulfillmentStatus,
  userName: users.find(({id: userId}) => userId === user)?.name,
})

// A page of the list, with the users its orders belong to
export interface OrderListPage extends Page<OrderSummary> {
  users: User[]
}

export const listOrders = async ({offset, limit}: {offset: number, limit: number}, signal?: AbortSignal): Promise<OrderListPage> => {
  const params = new URLSearchParams({offset: String(offset), limit: String(limit)})
  const page = readOrderPage(await send(`/orders?${params}`, {signal}))
  if (!page.list.length) return {total: page.total, list: [], users: []}

  const userIds = [...new Set(page.list.map(({user}) => user))]
  const users = readUsers(await send(`/users?${new URLSearchParams({ids: userIds.join(',')})}`, {signal}))
  return {total: page.total, list: page.list.map((order) => toSummary(order, users)), users}
}

export const getUser = async (id: string, signal?: AbortSignal): Promise<User> =>
  read(userSchema, 'user', await send(`/users/${encodeURIComponent(id)}`, {signal}))

// The order's user comes from getOrderUser: a cached one, or fetched
export const getOrder = async (id: string, getOrderUser: (id: string) => Promise<User>, signal?: AbortSignal): Promise<Order> => {
  const order = read(orderDtoSchema, 'order', await send(`/orders/${encodeURIComponent(id)}`, {signal}))
  return {...order, user: await getOrderUser(order.user)}
}

// Answers with the order as saved: the backend sets its updated date
export const saveOrder = async ({user, ...order}: Order): Promise<Order> => {
  const saved = read(orderDtoSchema, 'order', await send(`/orders/${encodeURIComponent(order.id)}`, {
    method: 'PUT',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({...order, user: user.id}),
  }))
  return {...saved, user}
}

export const removeOrder = async (id: string): Promise<void> => {
  await send(`/orders/${encodeURIComponent(id)}`, {method: 'DELETE'})
}

// A failure as shown to the user: its message, with its code when it has one
export const describeFailure = (error: Error) =>
  error instanceof BackendError && error.code ? `${error.message} (${error.code})` : error.message
