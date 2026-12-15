import {Atom} from '@borshch/utilities'
import {OrderList} from './order-list.js'
import {OrderListPresentation} from './order-list-presentation.js'
import {RenderOrderList} from './use-cases/render-order-list.js'
import {UpdateOrderList} from './use-cases/update-order-list.js'
import {OpenOrder} from './use-cases/open-order.js'
import {RemoveOrderFromList} from './use-cases/remove-order-from-list.js'
import {UpdateOrderInList} from './use-cases/update-order-in-list.js'
import {makeDisposableFacade} from '../facade/make-disposable-facade.js'

export const OrderListFacade = ({orderStore, userStore, navigator, notifier, orderEvents}) => {
  const orderList = Atom.of(OrderList.make())
  const lifetime = new AbortController()
  const updateOrderList = UpdateOrderList({orderList, orderStore, userStore, notifier, lifetime: lifetime.signal})
  const unsubscribeFromOrderSaved = orderEvents.on('orderSaved', UpdateOrderInList({orderList}))

  return makeDisposableFacade({
    presentation: orderList.view(OrderListPresentation.fromOrderList),
    render: RenderOrderList({orderList, updateOrderList}),
    update: updateOrderList,
    openOrder: OpenOrder({orderList, navigator, notifier}),
    removeOrder: RemoveOrderFromList({orderList, orderStore, notifier}),
  }, () => {
    unsubscribeFromOrderSaved()
    lifetime.abort()
  })
}
