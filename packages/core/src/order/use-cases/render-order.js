import {InputError} from '../../errors/input-error.js'
import {OrderPresentation} from '../order-presentation.js'
import {OrderRecord} from '../../dependencies/data-store/order-record.js'
import {UserRecord} from '../../dependencies/data-store/user-record.js'

export const RenderOrder = ({presentation, dataStore}) => {
  let abortController

  return async (id) => {
    if (presentation.get(OrderPresentation.isSaving))
      throw new InputError('Order is being saved', {code: 'order-is-saving'})
    abortController?.abort()
    abortController = new AbortController()
    const {signal} = abortController
    presentation.update(() => OrderPresentation.make({loading: true}))
    try {
      const order = OrderRecord.make(await dataStore.get('order', {id}, signal))
      signal.throwIfAborted()
      const user = UserRecord.make(await dataStore.get('user', order.user, signal))
      signal.throwIfAborted()
      presentation.update(OrderPresentation.setLoaded, {order, user})
    } catch (error) {
      if (signal.aborted) return
      presentation.update(OrderPresentation.setFailed, error)
    }
  }
}
