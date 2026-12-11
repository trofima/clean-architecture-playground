import {DataStoreMock, OrderPageStub} from '../dependencies/data-store/test-fixtures.js'
import {NavigatorMock} from '../dependencies/navigator/test-fixtures.js'
import {NotifierMock} from '../dependencies/notifier/test-fixtures.js'
import {OrderListFacade} from './order-list-facade.js'
import {OrderListPresentation} from './order-list-presentation.js'

export const setupOrderList = ({presentation: initialPresentation} = {}) => {
  const dataStore = new DataStoreMock()
  const navigator = new NavigatorMock()
  const notifier = new NotifierMock()
  dataStore.get.forArg(0, 'users').returns([])
  dataStore.get.forArg(0, 'orders').returns(OrderPageStub.make())
  const orderList = OrderListFacade({dataStore, navigator, notifier})
  if (initialPresentation) orderList.presentation.update(() => initialPresentation)
  return {
    orderList,
    presentation: orderList.presentation,
    dataStore, navigator, notifier,
  }
}

export const OrderListPresentationStub = {
  make: ({
    limit,
    list = [],
    offset = list.length,
    total = list.length,
    loading = false,
    error = undefined,
  } = {}) => ({...OrderListPresentation.make({limit}), list, offset, total, loading, error}),

  makeOrder: ({
    id = 'orderId',
    createdDate = '2024-01-01T00:00:00.000Z',
    user = 'User Name',
    sum = 0,
    paymentStatus = 'unpaid',
    fulfillmentStatus = 'pending',
    updating = false,
  } = {}) => ({id, createdDate, user, sum, paymentStatus, fulfillmentStatus, updating}),

  makeOrders: (count) => Array(count).fill(undefined).map(() => OrderListPresentationStub.makeOrder()),
}
