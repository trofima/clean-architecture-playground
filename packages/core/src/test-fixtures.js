import {OrderRecordStub, UserRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {OrderStoreMock, OrderPageStub} from './dependencies/order-store/test-fixtures.js'
import {UserStoreMock} from './dependencies/user-store/test-fixtures.js'
import {NavigatorMock} from './dependencies/navigator/test-fixtures.js'
import {NotifierMock} from './dependencies/notifier/test-fixtures.js'
import {PrompterMock} from './dependencies/prompter/test-fixtures.js'
import {makeOrderManagement} from './app.js'

export const setupOrderManagement = () => {
  const orderStore = new OrderStoreMock()
  const userStore = new UserStoreMock()
  const navigator = new NavigatorMock()
  const notifier = new NotifierMock()
  const prompter = new PrompterMock()
  orderStore.getOrder.returns(OrderRecordStub.make())
  orderStore.listOrders.returns(OrderPageStub.make())
  userStore.getUser.returns(UserRecordStub.make())
  userStore.getUsers.returns([])
  const orderManagement = makeOrderManagement({orderStore, userStore, navigator, notifier, prompter})
  return {orderManagement, orderStore, userStore, navigator, notifier, prompter}
}
