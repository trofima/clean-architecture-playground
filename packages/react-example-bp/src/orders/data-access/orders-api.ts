import * as z from 'zod/mini'
import type {ApiError, Order, OrderDto, OrderSummary, Page, User} from './order'
import {orderDtoSchema, orderPageSchema, userSchema, usersSchema} from './order-schemas'

export class InvalidResponseError extends Error {
  readonly code = 'invalid-response'
}

// The request never got an answer: retried by the query client, as the backend may come back
export class UnreachableError extends Error {
  readonly code = 'unreachable'

  constructor(options?: ErrorOptions) {
    super('The backend is unreachable', options)
  }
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
  const response = await fetch(url, init).catch((error: unknown) => {
    init?.signal?.throwIfAborted()
    throw new UnreachableError({cause: error})
  })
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

// A page of the list, with the users its orders belong to
export interface OrderListPage extends Page<OrderSummary> {
  users: User[]
}

export type GetUser = (id: string) => Promise<User>

export interface OrdersApiClient {
  listOrders(query: {offset: number, limit: number}, signal?: AbortSignal): Promise<OrderListPage>
  getUser(id: string, signal?: AbortSignal): Promise<User>
  // The order's user comes from getUser, unless a cached one is given
  getOrder(id: string, signal?: AbortSignal, getUser?: GetUser): Promise<Order>
  saveOrder(order: Order): Promise<Order>
  removeOrder(id: string): Promise<void>
}

export const createOrdersApi = (baseUrl = '/api'): OrdersApiClient => {
  const getUser = async (id: string, signal?: AbortSignal) =>
    parse(userSchema, 'user', await requestJson(`${baseUrl}/users/${encodeURIComponent(id)}`, {signal}))

  return {
    async listOrders({offset, limit}, signal) {
      const params = new URLSearchParams({offset: String(offset), limit: String(limit)})
      const rawPage = await requestJson(`${baseUrl}/orders?${params}`, {signal})
      const page = parse(orderPageSchema, 'order page', rawPage)
      if (!page.list.length) return {total: page.total, list: [], users: []}

      const userIds = [...new Set(page.list.map(({user}) => user))]
      const userParams = new URLSearchParams({ids: userIds.join(',')})
      const rawUsers = await requestJson(`${baseUrl}/users?${userParams}`, {signal})
      const users = parse(usersSchema, 'users', rawUsers)
      return {total: page.total, list: page.list.map((order) => toSummary(order, users)), users}
    },

    getUser,

    async getOrder(id, signal, getOrderUser = (userId) => getUser(userId, signal)) {
      const rawOrder = await requestJson(`${baseUrl}/orders/${encodeURIComponent(id)}`, {signal})
      const order = parse(orderDtoSchema, 'order', rawOrder)
      return {...order, user: await getOrderUser(order.user)}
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
  }
}

export const ordersApi = createOrdersApi()

export const toApiError = (error: unknown): ApiError => {
  if (error instanceof InvalidResponseError || error instanceof UnreachableError) return {message: error.message, code: error.code}
  if (error instanceof HttpApiError) return {message: error.message, code: error.code}
  return {message: error instanceof Error ? error.message : String(error)}
}
