import {apiUrl, requestJson, type RequestOptions} from './request.ts'
import {
  type Order,
  type OrderRecord,
  type User,
  orderRecordSchema,
  parseOrderPage,
  parseRecord,
  parseUsers,
  userSchema,
} from './schemas.ts'

export interface OrderListItem {
  id: string
  createdDate: string
  sum: number
  paymentStatus: OrderRecord['paymentStatus']
  fulfillmentStatus: OrderRecord['fulfillmentStatus']
  // Missing when the user is not found
  userName: string | undefined
}

export interface OrderPage {
  list: OrderListItem[]
  total: number
}

const orderUrl = (id: string) => `${apiUrl}/orders/${encodeURIComponent(id)}`

// A page of orders, with their users' names: the users are asked for at once, each once
export const listOrders = async ({offset, limit}: {offset: number, limit: number}, options: RequestOptions = {}): Promise<OrderPage> => {
  const query = new URLSearchParams({offset: String(offset), limit: String(limit)})
  const {list, total} = parseOrderPage(await requestJson(`${apiUrl}/orders?${query}`, options))
  if (!list.length) return {list: [], total}
  const userIds = [...new Set(list.map(({user}) => user))]
  const users = parseUsers(await requestJson(`${apiUrl}/users?${new URLSearchParams({ids: userIds.join(',')})}`, options))
  return {list: list.map((order) => toListItem(order, users)), total}
}

export const getOrder = async (id: string, options: RequestOptions = {}): Promise<Order> => {
  const order = parseRecord('order', orderRecordSchema, await requestJson(orderUrl(id), options))
  const user = parseRecord('user', userSchema, await requestJson(`${apiUrl}/users/${encodeURIComponent(order.user)}`, options))
  return {...order, user}
}

// Answers with the order as saved: the backend sets its updated date
export const saveOrder = async ({user, ...order}: Order, options: RequestOptions = {}): Promise<Order> => {
  const saved = parseRecord('order', orderRecordSchema, await requestJson(orderUrl(order.id), {...options, method: 'PUT', body: {...order, user: user.id}}))
  return {...saved, user}
}

export const removeOrder = async (id: string, options: RequestOptions = {}) => {
  await requestJson(orderUrl(id), {...options, method: 'DELETE'})
}

const toListItem = ({id, createdDate, sum, paymentStatus, fulfillmentStatus, user}: OrderRecord, users: User[]): OrderListItem => ({
  id,
  createdDate,
  sum,
  paymentStatus,
  fulfillmentStatus,
  userName: users.find(({id: userId}) => userId === user)?.name,
})
