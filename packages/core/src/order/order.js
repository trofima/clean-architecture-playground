import {OrderRecord} from '@clean-architecture-playground/domain'
import {InputError} from '../errors/input-error.js'

export const Order = {
  make: ({
    data = undefined,
    originalData = data && {...data},
    busy = false,
    error = undefined,
  } = {}) => ({
    data, busy, error, originalData,
    fieldErrors: {},
  }),

  setLoaded: (order, {orderRecord, userRecord}) => {
    const data = {...orderRecord, user: userRecord}
    return {...order, data, originalData: {...data}, busy: false, fieldErrors: {}}
  },

  setSaving: (order) => ({...order, busy: true}),

  setSaveFailed: (order) => ({...order, busy: false}),

  // What the store saved is the truth: it owns fields, such as when the order was last updated
  setSaved: (order, orderRecord) => {
    const data = {...orderRecord, user: order.data.user}
    return {...order, data, originalData: {...data}}
  },

  setCloseFailed: (order) => ({...order, busy: false}),

  discardChanges: (order) => ({...order, data: {...order.originalData}, fieldErrors: {}}),

  isLoading: ({data, busy}) => data === undefined && busy,

  isFailed: ({data, error}) => data === undefined && error !== undefined,

  isSaving: ({data, busy}) => data !== undefined && busy,

  hasChanges: ({data, originalData}) => data !== undefined && hasDifferences(data, originalData),

  hasFieldErrors: ({fieldErrors}) => Object.keys(fieldErrors).length > 0,

  isEditable: ({data, busy}) => data !== undefined && !busy,

  getEditState: (order) => {
    const hasChanges = Order.hasChanges(order)
    return {
      hasChanges,
      canSave: Order.isEditable(order) && hasChanges && !Order.hasFieldErrors(order),
    }
  },

  canSave: (order) => Order.getEditState(order).canSave,

  setFailed: (order, {message, code}) => ({...order, error: {message, code}, busy: false}),

  toOrderRecord: ({data: {user, ...rest}}) => ({...rest, user: user.id}),

  updateField: (order, {name, value}) => {
    if (!Order.isEditable(order)) throw new InputError('Order is not editable', {code: 'order-not-editable'})
    const {data, fieldErrors, ...rest} = order
    const field = editableFields[name]
    if (!field) throw new InputError(`Order field "${name}" is not editable`, {code: 'field-not-editable'})
    const updatedData = {...data, [name]: value}
    const {[name]: _, ...otherFieldErrors} = fieldErrors
    return ({
      ...rest,
      data: updatedData,
      fieldErrors: OrderRecord.isValidField(name, value) ? otherFieldErrors : {...otherFieldErrors, [name]: field.error},
    })
  },
}

// The rules come from the order record; the order decides which fields users edit, and how a broken rule reads
const editableFields = {
  paymentStatus: {
    error: {
      code: 'not-allowed-value',
      message: `Payment status must be one of: ${OrderRecord.paymentStatuses.join(', ')}`,
    },
  },
  fulfillmentStatus: {
    error: {
      code: 'not-allowed-value',
      message: `Fulfillment status must be one of: ${OrderRecord.fulfillmentStatuses.join(', ')}`,
    },
  },
  shippingAddress: {
    error: {code: 'required', message: 'Shipping address is required'},
  },
}

const hasDifferences = (data, originalData) => {
  if (data === originalData) return false
  for (const key in data) {
    const value = data[key]
    const original = originalData[key]
    if (value === original) continue
    if (!isObject(value) || !isObject(original) || hasDifferences(value, original)) return true
  }
  return false
}

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
