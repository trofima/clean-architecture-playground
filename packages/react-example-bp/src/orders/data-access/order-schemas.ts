import * as z from 'zod/mini'
import {type OrderChanges, type OrderDto, type User, fulfillmentStatuses, paymentStatuses} from './order'

const shippingAddress = z.string().check(z.regex(/\S/, 'Shipping address is required'))

export const orderDtoSchema = z.object({
  id: z.string(),
  createdDate: z.iso.datetime({offset: true}),
  updatedDate: z.iso.datetime({offset: true}),
  user: z.string(),
  sum: z.number().check(z.nonnegative()),
  paymentStatus: z.enum(paymentStatuses),
  fulfillmentStatus: z.enum(fulfillmentStatuses),
  shippingAddress,
}) satisfies z.ZodMiniType<OrderDto>

// The orders of a page are read one by one, as orders
export const orderPageSchema = z.object({
  total: z.int().check(z.nonnegative()),
  list: z.array(z.unknown()),
})

export const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  billingAddress: z.string(),
}) satisfies z.ZodMiniType<User>

export const orderChangesSchema = z.object({
  paymentStatus: z.enum(paymentStatuses),
  fulfillmentStatus: z.enum(fulfillmentStatuses),
  shippingAddress,
}) satisfies z.ZodMiniType<OrderChanges>
