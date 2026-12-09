import {DataStoreMock, OrderRecordStub, UserRecordStub} from '../dependencies/data-store/test-fixtures.js'
import {NavigatorMock} from '../dependencies/navigator/test-fixtures.js'
import {NotifierMock} from '../dependencies/notifier/test-fixtures.js'
import {OrderFacade} from './order-facade.js'
import {OrderPresentation} from './order-presentation.js'

export const setupOrder = ({presentation: initialPresentation} = {}) => {
  const dataStore = new DataStoreMock()
  const navigator = new NavigatorMock()
  const notifier = new NotifierMock()
  dataStore.get.forArg(0, 'order').returns(OrderRecordStub.make())
  dataStore.get.forArg(0, 'user').returns(UserRecordStub.make())
  const order = OrderFacade({dataStore, navigator, notifier})
  if (initialPresentation) order.presentation.update(() => initialPresentation)
  return {
    order,
    presentation: order.presentation,
    dataStore, navigator, notifier,
  }
}

export const setupLoadedOrder = async ({order: orderRecord = OrderRecordStub.make(), user = UserRecordStub.make()} = {}) => {
  const setup = setupOrder()
  setup.dataStore.get.for('order', {id: orderRecord.id}).returns(orderRecord)
  setup.dataStore.get.for('user', orderRecord.user).returns(user)
  await setup.order.render(orderRecord.id)
  return setup
}

export const OrderPresentationStub = {
  makeLoaded: ({order, user} = {}) => OrderPresentation.setLoaded(OrderPresentation.make(), {
    order: OrderRecordStub.make(order),
    user: UserRecordStub.make(user),
  }),
}
