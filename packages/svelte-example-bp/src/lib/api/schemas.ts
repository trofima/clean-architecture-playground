import * as z from 'zod'
import {ApiError} from './api-error.ts'

export const paymentStatuses = ['paid', 'unpaid'] as const
export const fulfillmentStatuses = ['pending', 'fulfilled'] as const

// The editable fields, with how a broken rule reads to the user
const editableFields = {
  paymentStatus: z.enum(paymentStatuses, {error: `Payment status must be one of: ${paymentStatuses.join(', ')}`}),
  fulfillmentStatus: z.enum(fulfillmentStatuses, {
    error: `Fulfillment status must be one of: ${fulfillmentStatuses.join(', ')}`,
  }),
  shippingAddress: z.string().regex(/\S/, {error: 'Shipping address is required'}),
}

const isoTimestamp = z.iso.datetime({offset: true})

export const orderRecordSchema = z.object({
  id: z.string(),
  createdDate: isoTimestamp,
  updatedDate: isoTimestamp,
  user: z.string(),
  sum: z.number().nonnegative(),
  ...editableFields,
})

export const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  billingAddress: z.string(),
})

export const orderChangesSchema = z.object(editableFields)

const orderPageSchema = z.object({
  list: z.array(z.unknown()),
  total: z.int().nonnegative(),
})

export type PaymentStatus = (typeof paymentStatuses)[number]
export type FulfillmentStatus = (typeof fulfillmentStatuses)[number]
export type OrderRecord = z.infer<typeof orderRecordSchema>
export type User = z.infer<typeof userSchema>
export type Order = Omit<OrderRecord, 'user'> & {user: User}
export type OrderChanges = z.infer<typeof orderChangesSchema>
export type EditableField = keyof OrderChanges
export type FieldErrors = Partial<Record<EditableField, string>>

// The backend's data is checked as it comes: data breaking the rules fails as an invalid record, naming its invalid fields
export const parseRecord = <T>(name: string, schema: z.ZodType<T>, data: unknown): T => {
  const result = schema.safeParse(data)
  if (result.success) return result.data
  const invalidFields = [...new Set(result.error.issues.flatMap(({path}) => path.length ? [String(path[0])] : []))]
  throw invalidRecord(name, invalidFields.length ? `has invalid fields: ${invalidFields.join(', ')}` : 'is not an object')
}

export const parseOrderPage = (data: unknown) => {
  const {list, total} = parseRecord('order page', orderPageSchema, data)
  if (total < list.length) throw invalidRecord('order page', 'total is less than list length')
  return {list: list.map((order) => parseRecord('order', orderRecordSchema, order)), total}
}

export const parseUsers = (data: unknown) => {
  if (!Array.isArray(data)) throw new ApiError('Invalid user records: is not a list', {code: 'invalid-record'})
  return data.map((user) => parseRecord('user', userSchema, user))
}

// The errors of the fields breaking their rules, by field
export const validateChanges = (changes: OrderChanges): FieldErrors => {
  const result = orderChangesSchema.safeParse(changes)
  if (result.success) return {}
  return Object.fromEntries(result.error.issues.map(({path: [field], message}) => [field, message]))
}

const invalidRecord = (name: string, reason: string) =>
  new ApiError(`Invalid ${name} record: ${reason}`, {code: 'invalid-record'})
