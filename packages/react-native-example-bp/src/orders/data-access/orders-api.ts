import * as z from 'zod/mini'
import {BACKEND_URL} from '@/shared/backend'
import type {ApiError, Order, OrderDto, OrderSummary, Page, User} from './order'
import {orderDtoSchema, orderPageSchema, userSchema, usersSchema} from './order-schemas'

export class InvalidResponseError extends Error {
  readonly code = 'invalid-response'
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
  const fields = [...new Set(result.error.issues.map(({path}) => path.join('.') || '(root)'))]
  throw new InvalidResponseError(`Invalid ${name}: has invalid fields: ${fields.join(', ')}`)
}

const requestJson = async (url: string, init?: RequestInit): Promise<unknown> => {
  let response: Response
  try {
    response = await fetch(url, init)
  } catch (error) {
    if (init?.signal?.aborted) throw error
    throw new HttpApiError('The backend is unreachable', 0, 'unreachable')
  }

  if (!response.ok) {
    const body = await response.json().catch(() => undefined) as Partial<ApiError> | undefined
    if (body?.message) throw new HttpApiError(body.message, response.status, body.code)
    throw new HttpApiError(`Request failed with ${response.status} ${response.statusText}`, response.status)
  }
  if (response.status === 204) return undefined
  const text = await response.text()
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

export const createOrdersApi = (baseUrl = BACKEND_URL): OrdersApiClient => ({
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
