// Standalone rules for the loaded editing state. No application imports.
const payment = ['paid', 'unpaid']
const fulfillment = ['pending', 'fulfilled']
const required = {code: 'required', message: 'Shipping address is required'}
export function selectForm(order, original) {
  const dirty = order.shippingAddress !== original.shippingAddress ||
    order.paymentStatus !== original.paymentStatus || order.fulfillmentStatus !== original.fulfillmentStatus
  const fieldErrors = {}
  if (!/\S/.test(order.shippingAddress)) fieldErrors.shippingAddress = required
  if (!payment.includes(order.paymentStatus))
    fieldErrors.paymentStatus = {code: 'not-allowed-value', message: 'Payment status must be one of: paid, unpaid'}
  if (!fulfillment.includes(order.fulfillmentStatus))
    fieldErrors.fulfillmentStatus = {code: 'not-allowed-value', message: 'Fulfillment status must be one of: pending, fulfilled'}
  return {status: 'editing', order, canSave: dirty && !Object.keys(fieldErrors).length,
    closeNeedsConfirmation: dirty, fieldErrors}
}

export function initialRows({records, user}) {
  return records.map(({id, createdDate, sum, paymentStatus, fulfillmentStatus}) =>
    ({id, createdDate, sum, paymentStatus, fulfillmentStatus, userName: user.name, updating: false}))
}

export function selectList(orders, pageSize) {
  const total = orders.length
  return {orders, total, page: Math.ceil(total / pageSize), pageSize, totalPages: Math.ceil(total / pageSize),
    loading: undefined, hasMore: false, canLoadMore: false, error: undefined}
}

// As in the BP examples, a save updates every occurrence of the order.
export function replaceStatus(orders, {id, paymentStatus, fulfillmentStatus}) {
  const row = orders.find(item => item.id === id)
  if (!row || row.updating) return orders
  return orders.map(item => item.id === id ? {...item, paymentStatus, fulfillmentStatus} : item)
}
