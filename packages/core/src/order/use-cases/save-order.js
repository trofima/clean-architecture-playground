import {OrderRecord} from '@clean-architecture-playground/domain'
import {InputError} from '../../errors/input-error.js'
import {Order} from '../order.js'
import {readRecord} from '../../dependencies/read-record.js'
import {OrderStoreError} from '../../dependencies/order-store/order-store.js'

export const makeSaveOrder = ({order, orderStore, navigator, notifier, orderEvents, lifetime}) => async () => {
  if (!order.get(Order.isEditable))
    throw new InputError('Order is not editable', {code: 'order-not-editable'})
  if (!order.get(Order.hasChanges))
    throw new InputError('Order without changes cannot be saved', {code: 'order-has-no-changes'})
  if (order.get(Order.hasFieldErrors))
    throw new InputError('Order with field errors cannot be saved', {code: 'order-has-field-errors'})
  order.update(Order.setSaving)
  const savedRecord = await storeOrder({order, orderStore, notifier})
  if (!savedRecord) return
  order.update(Order.setSaved, savedRecord)
  orderEvents.emit('orderSaved', savedRecord)
  // The order may have been left while saving: there is nothing to close then
  if (lifetime.aborted) return
  try {
    await navigator.close()
  } catch (error) {
    // Saved, but still open: it can be edited or closed again
    await handleError(Order.setCloseFailed, {order, notifier, error})
  }
}

// Answers with the saved record, or with nothing, when saving failed.
// An invalid saved record fails saving: the order cannot tell what it now is, and can be saved again
const storeOrder = async ({order, orderStore, notifier}) => {
  try {
    return readRecord(OrderRecord.make, await orderStore.saveOrder(order.get(Order.toOrderRecord)), OrderStoreError)
  } catch (error) {
    await handleError(Order.setSaveFailed, {order, notifier, error})
  }
}

const handleError = async (updateOrder, {order, notifier, error}) => {
  order.update(updateOrder)
  await notifier.notify({type: 'error', message: error.message})
}
