import {OrderPageStub} from '../dependencies/order-store/test-fixtures.js'
import {setupOrderManagement} from '../test-fixtures.js'
import {OrderList} from './order-list.js'

export const setupOrderList = () => {
  const setup = setupOrderManagement()
  const orderList = setup.orderManagement.makeOrderList()
  return {...setup, orderList, presentation: orderList.presentation}
}

export const setupRenderedOrderList = async ({orders = [], users = [], total = orders.length, pageSize} = {}) => {
  const setup = setupOrderList()
  setup.orderStore.listOrders.returns(OrderPageStub.make({list: orders, total}))
  setup.userStore.getUsers.returns(users)
  await setup.orderList.render({pageSize})
  setup.orderStore.listOrders.returns(OrderPageStub.make())
  setup.userStore.getUsers.returns([])
  return setup
}

export const OrderListStub = {
  make: ({
    limit,
    list = [],
    offset = list.length,
    total = list.length,
    loading = undefined,
    error = undefined,
  } = {}) => ({...OrderList.make({limit}), list, offset, total, loading, error}),

  makeOrder: ({
    id = 'orderId',
    createdDate = '2024-01-01T00:00:00.000Z',
    userName = 'User Name',
    sum = 0,
    paymentStatus = 'unpaid',
    fulfillmentStatus = 'pending',
    updating = false,
  } = {}) => ({id, createdDate, userName, sum, paymentStatus, fulfillmentStatus, updating}),

  makeOrders: (count) => Array(count).fill(undefined).map(() => OrderListStub.makeOrder()),
}
