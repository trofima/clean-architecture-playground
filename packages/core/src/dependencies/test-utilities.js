import {AsyncFunctionSpy} from '@borshch/utilities'
import {Order} from '../order/entities/order.js'
import {OrderList} from '../order-list/entities/order-list.js'
import {OrderFacade, OrderListFacade} from '../root.js'
import {User} from '../user/entities/user.js'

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

export const setupOrder = ({presentation: initialPresentation} = {}) => {
  const dataStore = new DataStoreMock()
  const navigator = new NavigatorMock()
  const notifier = new NotifierMock()
  dataStore.get.forArg(0, 'order').returns(Order.make())
  dataStore.get.forArg(0, 'user').returns(User.make())
  const order = OrderFacade({dataStore, navigator, notifier})
  if (initialPresentation) order.presentation.update(() => initialPresentation)
  return {
    order,
    presentation: order.presentation,
    dataStore, navigator, notifier,
  }
}
