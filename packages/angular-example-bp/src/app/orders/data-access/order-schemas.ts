import * as z from 'zod/mini';
import { type OrderDto, type Page, type User, fulfillmentStatuses, paymentStatuses } from './order';

// What the REST API must answer with. Its responses are checked against these at runtime:
// TypeScript types only describe what the app expects, not what arrives.

export const orderDtoSchema = z.object({
  id: z.string(),
  createdDate: z.iso.datetime(),
  updatedDate: z.iso.datetime(),
  user: z.string(),
  sum: z.number().check(z.nonnegative()),
  paymentStatus: z.enum(paymentStatuses),
  fulfillmentStatus: z.enum(fulfillmentStatuses),
  shippingAddress: z.string(),
}) satisfies z.ZodMiniType<OrderDto>;

export const orderPageSchema = z
  .object({
    total: z.int().check(z.nonnegative()),
    list: z.array(orderDtoSchema),
  })
  .check(
    z.refine(({ total, list }) => total >= list.length, { message: 'is less than the list length', path: ['total'] }),
  ) satisfies z.ZodMiniType<Page<OrderDto>>;

export const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  billingAddress: z.string(),
}) satisfies z.ZodMiniType<User>;

export const usersSchema = z.array(userSchema);
