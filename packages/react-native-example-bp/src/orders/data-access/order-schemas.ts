import * as z from 'zod/mini'
import {type OrderDto, type Page, type User, fulfillmentStatuses, paymentStatuses} from './order'

export const orderDtoSchema = z.object({
  id: z.string(),
  createdDate: z.iso.datetime(),
  updatedDate: z.iso.datetime(),
  user: z.string(),
  sum: z.number().check(z.nonnegative()),
  paymentStatus: z.enum(paymentStatuses),
  fulfillmentStatus: z.enum(fulfillmentStatuses),
  shippingAddress: z.string(),
}) satisfies z.ZodMiniType<OrderDto>

export const orderPageSchema = z
  .object({
    total: z.int().check(z.nonnegative()),
    list: z.array(orderDtoSchema),
  })
  .check(
    z.refine(({total, list}) => total >= list.length, {
      message: 'is less than the list length',
      path: ['total'],
    }),
  ) satisfies z.ZodMiniType<Page<OrderDto>>

export const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  billingAddress: z.string(),
}) satisfies z.ZodMiniType<User>

export const usersSchema = z.array(userSchema)

export const orderChangesSchema = z.object({
  paymentStatus: z.enum(paymentStatuses),
  fulfillmentStatus: z.enum(fulfillmentStatuses),
  shippingAddress: z.string().check(
    z.refine((value) => value.trim().length > 0, {
      message: 'Shipping address is required',
    }),
  ),
})
