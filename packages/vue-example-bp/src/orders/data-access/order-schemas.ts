import * as z from 'zod/mini'
import {type OrderDto, type Page, type User, fulfillmentStatuses, paymentStatuses} from './order'

export const orderChangesSchema = z.object({
  paymentStatus: z.enum(paymentStatuses, 'Payment status must be one of: paid, unpaid'),
  fulfillmentStatus: z.enum(fulfillmentStatuses, 'Fulfillment status must be one of: pending, fulfilled'),
  shippingAddress: z.string().check(z.regex(/\S/, 'Shipping address is required')),
})

// The backend accepts a space or T separator, fractional seconds and numeric UTC offsets.
const timestamp = z.string().check(z.regex(
  /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])[ T]([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d{1,9})?(Z| ?[+-]([01]\d|2[0-3])(:?[0-5]\d)?)$/,
))

export const orderDtoSchema = z.object({
  id: z.string(),
  createdDate: timestamp,
  updatedDate: timestamp,
  user: z.string(),
  sum: z.number().check(z.nonnegative()),
  ...orderChangesSchema.shape,
}) satisfies z.ZodMiniType<OrderDto>

const pageEnvelope = z
  .object({
    list: z.array(z.unknown()),
    total: z.int().check(z.nonnegative()),
  })
  .check(
    z.refine(({total, list}) => total >= list.length, {
      message: 'is less than the list length',
      path: ['total'],
    }),
  )

export const orderPageSchema = z.pipe(pageEnvelope, z.object({
  list: z.array(orderDtoSchema),
  total: z.number(),
})) satisfies z.ZodMiniType<Page<OrderDto>>

export const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  billingAddress: z.string(),
}) satisfies z.ZodMiniType<User>

export const usersSchema = z.array(userSchema)
