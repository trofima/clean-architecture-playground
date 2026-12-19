export const paymentStatuses = ['unpaid', 'paid'] as const
export type PaymentStatus = (typeof paymentStatuses)[number]

export const fulfillmentStatuses = ['pending', 'fulfilled'] as const
export type FulfillmentStatus = (typeof fulfillmentStatuses)[number]

export interface User {
  id: string
  name: string
  billingAddress: string
}

export interface OrderDto {
  id: string
  createdDate: string
  updatedDate: string
  user: string
  sum: number
  paymentStatus: PaymentStatus
  fulfillmentStatus: FulfillmentStatus
  shippingAddress: string
}

export interface Order extends Omit<OrderDto, 'user'> {
  user: User
}

export interface OrderSummary {
  id: string
  createdDate: string
  sum: number
  paymentStatus: PaymentStatus
  fulfillmentStatus: FulfillmentStatus
  userName: string | undefined
}

export interface OrderChanges {
  paymentStatus: PaymentStatus
  fulfillmentStatus: FulfillmentStatus
  shippingAddress: string
}

export interface Page<T> {
  list: T[]
  total: number
}

export interface ApiError {
  message: string
  code?: string
}
