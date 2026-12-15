import {OrderRecordStub} from '../dependencies/order-store/test-fixtures.js'
import {UserRecordStub} from '../dependencies/user-store/test-fixtures.js'
import {setupOrderManagement} from '../test-fixtures.js'
import {Order} from './order.js'

export const setupOrder = () => {
  const setup = setupOrderManagement()
  const order = setup.orderManagement.makeOrder()
  return {...setup, order, presentation: order.presentation}
}

export const setupLoadedOrder = async ({order: orderRecord = OrderRecordStub.make(), user = UserRecordStub.make()} = {}) => {
  const setup = setupOrder()
  setup.orderStore.getOrder.for(orderRecord.id).returns(orderRecord)
  setup.userStore.getUser.for(orderRecord.user).returns(user)
  await setup.order.render(orderRecord.id)
  return setup
}

export const OrderStub = {
  make: ({data, originalData = data && {...data}, busy = false, error, fieldErrors = {}} = {}) =>
    ({...Order.make({data, originalData, busy, error}), fieldErrors}),

  makeData: ({order, user} = {}) => ({...OrderRecordStub.make(order), user: UserRecordStub.make(user)}),

  makeLoaded: ({order, user} = {}) => OrderStub.make({data: OrderStub.makeData({order, user})}),
}
