import {InputError} from '../../errors/input-error.js'
import {Order} from '../order.js'

export const SaveOrder = ({order, orderStore, navigator, notifier, orderEvents, lifetime}) => async () => {
  if (!order.get(Order.isEditable))
    throw new InputError('Order is not editable', {code: 'order-not-editable'})
  if (!order.get(Order.hasChanges))
    throw new InputError('Order without changes cannot be saved', {code: 'order-has-no-changes'})
  if (order.get(Order.hasFieldErrors))
    throw new InputError('Order with field errors cannot be saved', {code: 'order-has-field-errors'})
  order.update(Order.setSaving)
  try {
    const orderRecord = order.get(Order.toOrderRecord)
    await orderStore.saveOrder(orderRecord)
    order.update(Order.setSaved)
    orderEvents.emit('orderSaved', orderRecord)
    // The order may have been left while saving: there is nothing to close then
    if (!lifetime.aborted) await navigator.close()
  } catch (error) {
    order.update(Order.setSaveFailed)
    await notifier.showNotification({type: 'error', message: error.message})
  }
}
