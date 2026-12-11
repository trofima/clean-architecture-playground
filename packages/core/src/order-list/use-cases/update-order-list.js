import {InputError} from '../../errors/input-error.js'
import {OrderListPresentation} from '../order-list-presentation.js'
import {OrderPage} from '../../dependencies/data-store/order-page.js'
import {UserRecord} from '../../dependencies/data-store/user-record.js'

export const UpdateOrderList = ({presentation, dataStore, notifier}) => async ({refresh = false} = {}) => {
  if (presentation.get(OrderListPresentation.isLoading))
    throw new InputError('Order list is already loading', {code: 'order-list-is-loading'})
  const presentationModel = presentation.update(OrderListPresentation.setLoading, true)
  try {
    const readOptions = OrderListPresentation.getReadOptions(presentationModel, {refresh})
    const orderList = OrderPage.validate(await dataStore.get('orders', readOptions))
    const uniqueUserIds = OrderPage.getUniqueUserIds(orderList)
    const users = !OrderPage.isEmpty(orderList) ? UserRecord.validateList(await dataStore.get('users', uniqueUserIds)) : []

    presentation.update(OrderListPresentation.update, {
      refresh,
      total: OrderPage.getTotal(orderList),
      list: mapUsers(orderList, users),
    })
  } catch (error) {
    presentation.update(OrderListPresentation.setError, error)
    if (OrderListPresentation.hasOrders(presentationModel))
      notifier.showNotification({type: 'error', message: error.message})
  }
}

const mapUsers = (orderList, users) => OrderPage.getList(orderList)
  .map(({user, ...rest}) => OrderListPresentation.makeOrder({
    user: users.find(({id: userId}) => userId === user)?.name,
    ...rest,
  }))
