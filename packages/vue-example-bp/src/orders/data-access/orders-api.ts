import * as z from 'zod/mini'
import type {ApiError, Order, OrderDto, OrderSummary, Page, User} from './order'
import {orderDtoSchema, orderPageSchema, userSchema, usersSchema} from './order-schemas'

export class InvalidResponseError extends Error {
  readonly code = 'invalid-record'
}

export class HttpApiError extends Error {
  readonly code?: string
  readonly status: number

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

const parse = <T>(schema: z.ZodMiniType<T>, name: string, body: unknown): T => {
  const result = z.safeParse(schema, body)
  if (result.success) return result.data
  const issues = result.error.issues
  if (name === 'order page' && issues[0]?.code === 'custom')
    throw new InvalidResponseError('Invalid order page record: total is less than list length')

  const path = issues[0]!.path
  if (name === 'users' && !path.length)
    throw new InvalidResponseError('Invalid user records: is not a list')

  // Report only the first malformed record, with its own field names.
  const index = path.findIndex(key => typeof key === 'number')
  const nested = index >= 0
  const record = nested ? (name === 'users' ? 'user' : 'order') : name
  const fields = issues
    .filter(issue => !nested || issue.path[index] === path[index])
    .map(issue => issue.path[index + 1])
    .filter(Boolean)
  const reason = fields.length ? `has invalid fields: ${[...new Set(fields)].join(', ')}` : 'is not an object'
  throw new InvalidResponseError(`Invalid ${record} record: ${reason}`)
}

const requestJson = async (url: string, init: RequestInit): Promise<unknown> => {
  const {signal} = init
  signal?.throwIfAborted()
  let response: Response
  try {
    response = await fetch(url, init)
  } catch {
    signal?.throwIfAborted()
    throw new HttpApiError('The backend is unreachable', 0, 'unreachable')
  }
  if (!response.ok) {
    const body = await response.json().catch(() => undefined) as Partial<ApiError> | undefined
    if (typeof body?.message === 'string') {
      const code = typeof body.code === 'string' ? body.code : undefined
      throw new HttpApiError(body.message, response.status, code)
    }
    throw new HttpApiError(`The backend failed with ${response.status} ${response.statusText}`, response.status, 'backend-failure')
  }
  if (response.status === 204) return undefined
  const text = await response.text()
  signal?.throwIfAborted()
  return text ? JSON.parse(text) : undefined
}

const toSummary = ({id, createdDate, sum, paymentStatus, fulfillmentStatus, user}: OrderDto, users: User[]): OrderSummary => ({
  id,
  createdDate,
  sum,
  paymentStatus,
  fulfillmentStatus,
  userName: users.find(({id: userId}) => userId === user)?.name,
})

export interface OrdersApiClient {
  listOrders(query: {offset: number, limit: number}, signal?: AbortSignal): Promise<Page<OrderSummary>>
  getOrder(id: string, signal?: AbortSignal): Promise<Order>
  saveOrder(order: Order): Promise<Order>
  removeOrder(id: string): Promise<void>
}

export const createOrdersApi = (baseUrl = '/api'): OrdersApiClient => ({
  async listOrders({offset, limit}, signal) {
    const params = new URLSearchParams({offset: String(offset), limit: String(limit)})
    const rawPage = await requestJson(`${baseUrl}/orders?${params}`, {signal})
    const page = parse(orderPageSchema, 'order page', rawPage)
    if (!page.list.length) return {total: page.total, list: []}

    const userIds = [...new Set(page.list.map(({user}) => user))]
    const userParams = new URLSearchParams({ids: userIds.join(',')})
    const rawUsers = await requestJson(`${baseUrl}/users?${userParams}`, {signal})
    const users = parse(usersSchema, 'users', rawUsers)
    return {total: page.total, list: page.list.map((order) => toSummary(order, users))}
  },

  async getOrder(id, signal) {
    const rawOrder = await requestJson(`${baseUrl}/orders/${encodeURIComponent(id)}`, {signal})
    const order = parse(orderDtoSchema, 'order', rawOrder)
    const rawUser = await requestJson(`${baseUrl}/users/${encodeURIComponent(order.user)}`, {signal})
    const user = parse(userSchema, 'user', rawUser)
    return {...order, user}
  },

  async saveOrder({user, ...order}) {
    const rawSaved = await requestJson(`${baseUrl}/orders/${encodeURIComponent(order.id)}`, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({...order, user: user.id}),
    })
    const saved = parse(orderDtoSchema, 'order', rawSaved)
    return {...saved, user}
  },

  async removeOrder(id) {
    await requestJson(`${baseUrl}/orders/${encodeURIComponent(id)}`, {method: 'DELETE'})
  },
})

export const ordersApi = createOrdersApi()

export const toApiError = (error: unknown): ApiError => {
  if (error instanceof InvalidResponseError) return {message: error.message, code: error.code}
  if (error instanceof HttpApiError) return {message: error.message, code: error.code}
  return {message: error instanceof Error ? error.message : String(error)}
}
