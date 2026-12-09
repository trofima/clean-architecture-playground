import {OrderPresentation} from '../order-presentation.js'
import {OrderRecord} from '../../dependencies/data-store/order-record.js'
import {UserRecord} from '../../dependencies/data-store/user-record.js'

export const RenderOrder = ({presentation, dataStore}) => async (id) => {
  presentation.update(() => OrderPresentation.make({loading: true}))
  try {
    const order = OrderRecord.validate(await dataStore.get('order', {id}))
    const user = UserRecord.validate(await dataStore.get('user', order.user))
    presentation.update(OrderPresentation.setLoaded, {order, user})
  } catch (error) {
    presentation.update(OrderPresentation.setFailed, error)
  }
}
