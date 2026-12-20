import {Atom} from '@borshch/utilities'
import {OrderList} from './order-list.js'
import {OrderListPresentation} from './order-list-presentation.js'
import {makeRenderOrderList} from './use-cases/render-order-list.js'
import {makeUpdateOrderList} from './use-cases/update-order-list.js'
import {makeOpenOrder} from './use-cases/open-order.js'
import {makeRemoveOrderFromList} from './use-cases/remove-order-from-list.js'
import {makeUpdateOrderInList} from './use-cases/update-order-in-list.js'
import {makeDisposableFacade} from '../facade/make-disposable-facade.js'

export const makeOrderListFacade = ({orderStore, userStore, navigator, notifier, prompter, orderEvents}) => {
  const orderList = Atom.of(OrderList.make())
  const lifetime = new AbortController()
  const updateOrderList = makeUpdateOrderList({orderList, orderStore, userStore, notifier, lifetime: lifetime.signal})
  const unsubscribeFromOrderSaved = orderEvents.on('orderSaved', makeUpdateOrderInList({orderList}))

  return makeDisposableFacade({
    presentation: orderList.view(OrderListPresentation.fromOrderList),
    render: makeRenderOrderList({orderList, updateOrderList}),
    update: updateOrderList,
    openOrder: makeOpenOrder({orderList, navigator, notifier}),
    removeOrder: makeRemoveOrderFromList({orderList, orderStore, notifier, prompter}),
  }, () => {
    unsubscribeFromOrderSaved()
    lifetime.abort()
  })
}
