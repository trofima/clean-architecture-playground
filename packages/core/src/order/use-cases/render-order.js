import {InputError} from '../../errors/input-error.js'
import {Order} from '../order.js'
import {OrderRecord} from '../../dependencies/order-store/order-record.js'
import {UserRecord} from '../../dependencies/user-store/user-record.js'

export const RenderOrder = ({order, orderStore, userStore, lifetime}) => {
  let abortController

  return async (id) => {
    if (order.get(Order.isSaving))
      throw new InputError('Order is being saved', {code: 'order-is-saving'})
    abortController?.abort()
    abortController = new AbortController()
    const signal = AbortSignal.any([lifetime, abortController.signal])
    order.update(() => Order.make({busy: true}))
    try {
      const orderRecord = OrderRecord.make(await orderStore.getOrder(id, {signal}))
      signal.throwIfAborted()
      const userRecord = UserRecord.make(await userStore.getUser(orderRecord.user, {signal}))
      signal.throwIfAborted()
      order.update(Order.setLoaded, {orderRecord, userRecord})
    } catch (error) {
      if (signal.aborted) return
      order.update(Order.setFailed, error)
    }
  }
}
