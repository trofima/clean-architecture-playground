import {z} from 'zod'
import {ApiError} from './api-error.js'
import {fulfillmentStatuses, paymentStatuses, type OrderPage, type OrderRecord, type User} from './types.js'

// Only full ISO strings, as the server writes them (no date-only or offset forms)
const isoDate = z.string().refine((value) => !Number.isNaN(Date.parse(value)) && new Date(value).toISOString() === value)

// Unknown fields are stripped: the app only keeps what it knows
const orderRecordSchema = z.object({
  id: z.string(),
  createdDate: isoDate,
  updatedDate: isoDate,
  user: z.string(),
  sum: z.number().nonnegative(),
  paymentStatus: z.enum(paymentStatuses),
  fulfillmentStatus: z.enum(fulfillmentStatuses),
  shippingAddress: z.string(),
})

const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  billingAddress: z.string(),
})

const orderPageSchema = z.object({
  list: z.array(z.unknown()),
  total: z.number().int().nonnegative(),
}).refine(({list, total}) => total >= list.length, {message: 'total is less than list length', path: []})

const isPlainObject = (value: unknown): value is object =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const parseRecord = <T>(schema: z.ZodType<T>, name: string, value: unknown): T => {
  if (!isPlainObject(value)) throw ApiError.invalidRecord(name, 'is not an object')
  const result = schema.safeParse(value)
  if (result.success) return result.data
  const fieldIssues = result.error.issues.filter(({path}) => path.length)
  if (!fieldIssues.length) throw ApiError.invalidRecord(name, result.error.issues[0].message)
  const fields = [...new Set(fieldIssues.map(({path}) => String(path[0])))]
  throw ApiError.invalidRecord(name, `has invalid fields: ${fields.join(', ')}`)
}

export const parseOrderRecord = (value: unknown): OrderRecord => parseRecord(orderRecordSchema, 'order', value)

export const parseUser = (value: unknown): User => parseRecord(userSchema, 'user', value)

export const parseUsers = (value: unknown): User[] => {
  if (!Array.isArray(value)) throw new ApiError('Invalid user records: is not a list', 'invalid-record')
  return value.map(parseUser)
}

export const parseOrderPage = (value: unknown): OrderPage => {
  const {list, total} = parseRecord(orderPageSchema, 'order page', value)
  return {list: list.map(parseOrderRecord), total}
}
