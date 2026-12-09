import {InputError} from '../errors/input-error.js'
import {OrderRecord} from '../dependencies/data-store/order-record.js'
import {isNonBlankString, oneOf} from '../validation/validation.js'

export const OrderPresentation = {
  make: ({
    data = {},
    originalData = {...data},
    loading = false,
    error = undefined,
  } = {}) => ({data, loading, error, originalData, hasChanges: hasChanges(data, originalData), fieldErrors: {}}),

  makeData: ({
    id = '',
    createdDate = '',
    updatedDate = '',
    user = {id: '', name: '', billingAddress: ''},
    sum = 0,
    paymentStatus = '',
    fulfillmentStatus = '',
    shippingAddress = '',
  } = {}) =>
    ({id, createdDate, updatedDate, user, sum, paymentStatus, fulfillmentStatus, shippingAddress}),

  setData: (order, data) => ({...order, data, originalData: {...data}, loading: false, fieldErrors: {}}),

  setLoading: (order, loading) => ({...order, loading}),

  hasFieldErrors: ({fieldErrors}) => Object.keys(fieldErrors).length > 0,

  setFailed: (order, {message, code}) => ({...order, error: {message, code}, loading: false}),

  updateField: ({data, fieldErrors, ...rest}, {name, value}) => {
    const rule = fieldRules[name]
    if (!rule) throw new InputError(`Order field "${name}" is not editable`, {code: 'field-not-editable'})
    const updatedData = {...data, [name]: value}
    const {[name]: _, ...otherFieldErrors} = fieldErrors
    return ({
      ...rest,
      data: updatedData,
      hasChanges: hasChanges(updatedData, rest.originalData),
      fieldErrors: rule.isValid(value) ? otherFieldErrors : {...otherFieldErrors, [name]: rule.error},
    })
  },
}

const fieldRules = {
  paymentStatus: {
    isValid: oneOf(...OrderRecord.paymentStatuses),
    error: {
      code: 'not-allowed-value',
      message: `Payment status must be one of: ${OrderRecord.paymentStatuses.join(', ')}`,
    },
  },
  fulfillmentStatus: {
    isValid: oneOf(...OrderRecord.fulfillmentStatuses),
    error: {
      code: 'not-allowed-value',
      message: `Fulfillment status must be one of: ${OrderRecord.fulfillmentStatuses.join(', ')}`,
    },
  },
  shippingAddress: {
    isValid: isNonBlankString,
    error: {code: 'required', message: 'Shipping address is required'},
  },
}

const hasChanges = (data, originalData) => {
  for (const [key, value] of Object.entries(data))
    if (typeof value === 'object') hasChanges(value, originalData[key])
    else if (value !== originalData[key]) return true
  return false
}
