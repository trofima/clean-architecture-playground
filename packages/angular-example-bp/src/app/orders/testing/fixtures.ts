import type { Order, OrderSummary, Page } from '../data-access/order';

export const makeOrderSummary = (overrides: Partial<OrderSummary> = {}): OrderSummary => ({
  id: '1',
  createdDate: '2023-11-12T08:12:01.010Z',
  sum: 1234.5,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  userName: 'evan Gutmann',
  ...overrides,
});

export const makeOrder = (overrides: Partial<Order> = {}): Order => ({
  id: '5',
  createdDate: '2023-11-12T08:12:01.010Z',
  updatedDate: '2024-12-24T17:57:03.444Z',
  user: { id: 'u1', name: 'A Name', billingAddress: 'Billing address' },
  sum: 1.125,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  shippingAddress: 'Shipping address',
  ...overrides,
});

/** A page of orders with the given ids. */
export const makePage = (ids: string[], total = ids.length): Page<OrderSummary> => ({
  total,
  list: ids.map((id) => makeOrderSummary({ id })),
});
