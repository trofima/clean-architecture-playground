import {OrderRecord, UserRecord} from '@clean-architecture-playground/domain'
import {InputError} from '../../errors/input-error.js'
import {Order} from '../order.js'
import {readRecord} from '../../dependencies/read-record.js'
import {OrderStoreError} from '../../dependencies/order-store/order-store.js'
import {UserStoreError} from '../../dependencies/user-store/user-store.js'

export const makeRenderOrder = ({order, orderStore, userStore, lifetime}) => {
  let abortController

  return async (id) => {
    if (order.get(Order.isSaving))
      throw new InputError('Order is being saved', {code: 'order-is-saving'})
    abortController?.abort()
    abortController = new AbortController()
    const signal = AbortSignal.any([lifetime, abortController.signal])
    order.update(() => Order.make({busy: true}))
    try {
      const orderRecord = readRecord(OrderRecord.make, await orderStore.getOrder(id, {signal}), OrderStoreError)
      signal.throwIfAborted()
      const userRecord = readRecord(UserRecord.make, await userStore.getUser(orderRecord.user, {signal}), UserStoreError)
      signal.throwIfAborted()
      order.update(Order.setLoaded, {orderRecord, userRecord})
    } catch (error) {
      if (signal.aborted) return
      order.update(Order.setFailed, error)
    }
  }
}
