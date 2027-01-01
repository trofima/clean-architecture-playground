import {Order} from './order.js'

export const OrderPresentation = {
  fromOrder: (order) => {
    const status = getStatus(order)
    if (status === 'editing' || status === 'saving') {
      const {hasChanges, canSave} = Order.getEditState(order)
      return {
        status,
        order: order.data,
        canSave,
        closeNeedsConfirmation: hasChanges,
        fieldErrors: order.fieldErrors,
      }
    }
    if (status === 'failed') return {status, error: order.error}
    return {status}
  },
}

const getStatus = (order) => {
  if (Order.isSaving(order)) return 'saving'
  if (Order.isEditable(order)) return 'editing'
  if (Order.isLoading(order)) return 'loading'
  if (Order.isFailed(order)) return 'failed'
  return undefined
}
