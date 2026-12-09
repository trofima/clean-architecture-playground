import {DataStoreMock} from '../dependencies/data-store/test-fixtures.js'
import {NavigatorMock} from '../dependencies/navigator/test-fixtures.js'
import {NotifierMock} from '../dependencies/notifier/test-fixtures.js'
import {OrderRecordStub} from '../dependencies/data-store/test-fixtures.js'
import {UserRecord} from '../dependencies/data-store/user-record.js'
import {OrderFacade} from './order-facade.js'

export const setupOrder = ({presentation: initialPresentation} = {}) => {
  const dataStore = new DataStoreMock()
  const navigator = new NavigatorMock()
  const notifier = new NotifierMock()
  dataStore.get.forArg(0, 'order').returns(OrderRecordStub.make())
  dataStore.get.forArg(0, 'user').returns(UserRecord.make())
  const order = OrderFacade({dataStore, navigator, notifier})
  if (initialPresentation) order.presentation.update(() => initialPresentation)
  return {
    order,
    presentation: order.presentation,
    dataStore, navigator, notifier,
  }
}
