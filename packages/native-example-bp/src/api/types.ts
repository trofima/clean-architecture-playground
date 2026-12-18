export const paymentStatuses = ['paid', 'unpaid'] as const
export const fulfillmentStatuses = ['pending', 'fulfilled'] as const

export type PaymentStatus = typeof paymentStatuses[number]
export type FulfillmentStatus = typeof fulfillmentStatuses[number]

// An order as the server stores it: its user is referenced by id
export interface OrderRecord {
  id: string
  createdDate: string
  updatedDate: string
  user: string
  sum: number
  paymentStatus: PaymentStatus
  fulfillmentStatus: FulfillmentStatus
  shippingAddress: string
}

export interface User {
  id: string
  name: string
  billingAddress: string
}

export interface OrderPage {
  list: OrderRecord[]
  total: number
}

export interface PageQuery {
  offset: number
  limit: number
}

export interface RequestOptions {
  signal?: AbortSignal
}

// The server's endpoints. Their answers are not trusted: ShopApi validates them
export interface ShopBackend {
  listOrders(query: PageQuery, options?: RequestOptions): Promise<unknown>
  getOrder(id: string, options?: RequestOptions): Promise<unknown>
  saveOrder(order: OrderRecord): Promise<unknown>
  removeOrder(id: string): Promise<unknown>
  getUser(id: string, options?: RequestOptions): Promise<unknown>
  getUsers(ids: string[], options?: RequestOptions): Promise<unknown>
}
