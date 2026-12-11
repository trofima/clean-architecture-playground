import {InputError} from '../../errors/input-error.js'
import {OrderListPresentation} from '../order-list-presentation.js'
import {OrderPage} from '../../dependencies/data-store/order-page.js'
import {UserRecord} from '../../dependencies/data-store/user-record.js'

export const UpdateOrderList = ({presentation, dataStore, notifier}) => async ({refresh = false} = {}) => {
  if (presentation.get(OrderListPresentation.isLoading))
    throw new InputError('Order list is already loading', {code: 'order-list-is-loading'})
  const presentationModel = presentation.update(OrderListPresentation.setLoading, true)
  try {
    const query = refresh
      ? OrderListPresentation.getRefreshQuery(presentationModel)
      : OrderListPresentation.getNextPageQuery(presentationModel)
    const page = OrderPage.make(await dataStore.get('orders', query))
    const users = !OrderPage.isEmpty(page)
      ? UserRecord.makeList(await dataStore.get('users', OrderPage.getUniqueUserIds(page)))
      : []

    presentation.update(refresh ? OrderListPresentation.refresh : OrderListPresentation.appendPage, {page, users})
  } catch (error) {
    presentation.update(OrderListPresentation.setError, error)
    if (OrderListPresentation.hasOrders(presentationModel))
      notifier.showNotification({type: 'error', message: error.message})
  }
}
