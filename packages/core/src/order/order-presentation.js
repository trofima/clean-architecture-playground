import {InputError} from '../errors/input-error.js'

export const OrderPresentation = {
  make: ({
    data = {},
    originalData = {...data},
    loading = false,
    error = undefined,
  } = {}) => ({data, loading, error, originalData, hasChanges: hasChanges(data, originalData)}),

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

  setData: (order, data) => ({...order, data, originalData: {...data}, loading: false}),

  setLoading: (order, loading) => ({...order, loading}),

  setFailed: (order, {message, code}) => ({...order, error: {message, code}, loading: false}),

  updateField: ({data, ...rest}, {name, value}) => {
    if (!editableFields.includes(name)) throw new InputError(`Order field "${name}" is not editable`, {code: 'field-not-editable'})
    const updatedData = {...data, [name]: value}
    return ({
      ...rest,
      data: updatedData,
      hasChanges: hasChanges(updatedData, rest.originalData),
    })
  },
}

const editableFields = ['paymentStatus', 'fulfillmentStatus', 'shippingAddress']

const hasChanges = (data, originalData) => {
  for (const [key, value] of Object.entries(data))
    if (typeof value === 'object') hasChanges(value, originalData[key])
    else if (value !== originalData[key]) return true
  return false
}
