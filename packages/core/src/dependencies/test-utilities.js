import {AsyncFunctionSpy} from '@borshch/utilities'
import {Order} from '../order/entities/order.js'
import {OrderList} from '../order-list/entities/order-list.js'
import {OrderListFacade} from '../root.js'

export class DataStoreMock {
  get = new AsyncFunctionSpy()
  set = new AsyncFunctionSpy()
  remove = new AsyncFunctionSpy()
}

export class NavigatorMock {
  open = new AsyncFunctionSpy()
  openModal = new AsyncFunctionSpy()
  close = new AsyncFunctionSpy()
}

export class NotifierMock {
  showNotification = new AsyncFunctionSpy()
  confirm = new AsyncFunctionSpy()
}

export const makeDummyOrders = (count) => Array(count).fill(undefined).map(Order.make)

export const setupOrderList = ({presentation: initialPresentation} = {}) => {
  const dataStore = new DataStoreMock()
  const navigator = new NavigatorMock()
  const notifier = new NotifierMock()
  dataStore.get.forArg(0, 'users').returns([])
  dataStore.get.forArg(0, 'orders').returns(OrderList.make())
  const orderList = OrderListFacade({dataStore, navigator, notifier})
  if (initialPresentation) orderList.presentation.update(() => initialPresentation)
  return {
    orderList,
    presentation: orderList.presentation,
    dataStore, navigator, notifier,
  }
}
