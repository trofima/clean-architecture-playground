import {UserRecord} from '@clean-architecture-playground/domain'
import {InputError} from '../../errors/input-error.js'
import {OrderList} from '../order-list.js'
import {OrderPage} from '../../dependencies/order-store/order-page.js'
import {readRecord} from '../../dependencies/read-record.js'
import {UserStoreError} from '../../dependencies/user-store/user-store.js'

export const makeUpdateOrderList = ({orderList, orderStore, userStore, notifier, lifetime}) => {
  let abortController

  return async ({refresh = false} = {}) => {
    if (!refresh && orderList.get(OrderList.isLoading))
      throw new InputError('Order list is already loading', {code: 'order-list-is-loading'})
    if (!refresh && !orderList.get(OrderList.canLoadMore))
      throw new InputError('Order list cannot load more orders', {code: 'order-list-cannot-load-more'})
    if (refresh) abortController?.abort()
    abortController = new AbortController()
    const signal = AbortSignal.any([lifetime, abortController.signal])
    const listBeforeLoading = orderList.update(OrderList.startLoading, {refresh})
    try {
      const query = refresh
        ? OrderList.getRefreshQuery(listBeforeLoading)
        : OrderList.getNextPageQuery(listBeforeLoading)
      const page = OrderPage.make(await orderStore.listOrders(query, {signal}))
      signal.throwIfAborted()
      const users = !OrderPage.isEmpty(page)
        ? readRecord(UserRecord.makeList, await userStore.getUsers(OrderPage.getUniqueUserIds(page), {signal}), UserStoreError)
        : []
      signal.throwIfAborted()

      orderList.update(refresh ? OrderList.refresh : OrderList.appendPage, {page, users})
    } catch (error) {
      if (signal.aborted) return
      orderList.update(OrderList.setError, error)
      if (OrderList.hasOrders(listBeforeLoading))
        notifier.notify({type: 'error', message: error.message})
    }
  }
}
