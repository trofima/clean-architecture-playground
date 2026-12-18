import {InputError} from '../../errors/input-error.js'
import {Order} from '../order.js'

export const makeSaveOrder = ({order, orderStore, navigator, notifier, orderEvents, lifetime}) => async () => {
  if (!order.get(Order.isEditable))
    throw new InputError('Order is not editable', {code: 'order-not-editable'})
  if (!order.get(Order.hasChanges))
    throw new InputError('Order without changes cannot be saved', {code: 'order-has-no-changes'})
  if (order.get(Order.hasFieldErrors))
    throw new InputError('Order with field errors cannot be saved', {code: 'order-has-field-errors'})
  order.update(Order.setSaving)
  const orderRecord = order.get(Order.toOrderRecord)
  try {
    await orderStore.saveOrder(orderRecord)
  } catch (error) {
    order.update(Order.setSaveFailed)
    return notifier.showNotification({type: 'error', message: error.message})
  }
  order.update(Order.setSaved)
  orderEvents.emit('orderSaved', orderRecord)
  // The order may have been left while saving: there is nothing to close then
  if (lifetime.aborted) return
  try {
    await navigator.close()
  } catch (error) {
    // Saved, but still open: it can be edited or closed again
    order.update(Order.setCloseFailed)
    await notifier.showNotification({type: 'error', message: error.message})
  }
}
