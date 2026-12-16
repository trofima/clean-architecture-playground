export const paymentStatuses = ['unpaid', 'paid'] as const;
export const fulfillmentStatuses = ['pending', 'fulfilled'] as const;

export type PaymentStatus = (typeof paymentStatuses)[number];
export type FulfillmentStatus = (typeof fulfillmentStatuses)[number];

/** An order as the REST API sends it: the user is referenced by id. */
export interface OrderDto {
  id: string;
  createdDate: string;
  updatedDate: string;
  user: string;
  sum: number;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  shippingAddress: string;
}

export interface User {
  id: string;
  name: string;
  billingAddress: string;
}

export interface Page<T> {
  total: number;
  list: T[];
}

/** A row of the order list. */
export interface OrderSummary {
  id: string;
  createdDate: string;
  sum: number;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  userName?: string;
}

/** An order with its user, as the order page shows it. */
export interface Order extends Omit<OrderDto, 'user'> {
  user: User;
}

/** The fields of an order a manager can edit. */
export type OrderChanges = Pick<Order, 'paymentStatus' | 'fulfillmentStatus' | 'shippingAddress'>;

export interface ApiError {
  message: string;
  code?: string;
}
