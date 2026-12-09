import {DataStoreMock, OrderPageStub} from '../dependencies/data-store/test-fixtures.js'
import {NavigatorMock} from '../dependencies/navigator/test-fixtures.js'
import {NotifierMock} from '../dependencies/notifier/test-fixtures.js'
import {OrderListFacade} from './order-list-facade.js'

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
