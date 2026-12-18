import * as v from 'valibot'
import {parseRecord} from '../parse-record.js'

const paymentStatuses = ['paid', 'unpaid']
const fulfillmentStatuses = ['pending', 'fulfilled']

const fields = {
  id: v.string(),
  createdDate: v.pipe(v.string(), v.isoTimestamp()),
  updatedDate: v.pipe(v.string(), v.isoTimestamp()),
  user: v.string(),
  sum: v.pipe(v.number(), v.finite(), v.minValue(0)),
  paymentStatus: v.picklist(paymentStatuses),
  fulfillmentStatus: v.picklist(fulfillmentStatuses),
  shippingAddress: v.pipe(v.string(), v.regex(/\S/)),
}

const schema = v.object(fields)

export const OrderRecord = {
  paymentStatuses,

  fulfillmentStatuses,

  make: (record) => parseRecord('order', schema, record),

  isValidField: (name, value) => Object.hasOwn(fields, name) && v.is(fields[name], value),
}
