import {InputError} from '../errors/input-error.js'
import {OrderRecord} from '../dependencies/data-store/order-record.js'
import {isNonBlankString, isObject, oneOf} from '../validation/validation.js'

export const OrderPresentation = {
  make: ({
    data = undefined,
    originalData = data && {...data},
    loading = false,
    error = undefined,
  } = {}) => ({
    data, loading, error, originalData,
    hasChanges: data ? hasChanges(data, originalData) : false,
    fieldErrors: {},
  }),

  setLoaded: (presentation, {order, user}) => {
    const data = {...order, user}
    return {...presentation, data, originalData: {...data}, loading: false, hasChanges: false, fieldErrors: {}}
  },

  setLoading: (presentation, loading) => ({...presentation, loading}),

  isSaving: ({data, loading}) => data !== undefined && loading,

  hasChanges: ({hasChanges}) => hasChanges,

  hasFieldErrors: ({fieldErrors}) => Object.keys(fieldErrors).length > 0,

  isEditable: ({data, loading}) => data !== undefined && !loading,

  setFailed: (presentation, {message, code}) => ({...presentation, error: {message, code}, loading: false}),

  toOrderRecord: ({data: {user, ...rest}}) => ({...rest, user: user.id}),

  updateField: (presentation, {name, value}) => {
    if (!OrderPresentation.isEditable(presentation)) throw new InputError('Order is not editable', {code: 'order-not-editable'})
    const {data, fieldErrors, ...rest} = presentation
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

const hasChanges = (data, originalData) => Object.entries(data).some(([key, value]) =>
  isObject(value) && isObject(originalData[key]) ? hasChanges(value, originalData[key]) : value !== originalData[key])
