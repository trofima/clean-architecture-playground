import {isIsoDate, isNonNegativeNumber, isString, oneOf} from '../../validation/validation.js'
import {validateRecord} from './data-store.js'

export const OrderRecord = {
  paymentStatuses: ['paid', 'unpaid'],

  fulfillmentStatuses: ['pending', 'fulfilled'],

  validate: (record) => validateRecord('order', record, {
    id: isString,
    createdDate: isIsoDate,
    updatedDate: isIsoDate,
    user: isString,
    sum: isNonNegativeNumber,
    paymentStatus: oneOf(...OrderRecord.paymentStatuses),
    fulfillmentStatus: oneOf(...OrderRecord.fulfillmentStatuses),
    shippingAddress: isString,
  }),
}
