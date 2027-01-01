import {makeOrderFacade} from '../../../../packages/core/src/order/order-facade.js'
import {makeOrderListFacade} from '../../../../packages/core/src/order-list/order-list-facade.js'
import {makeOrderController} from '../../../../packages/native-example/src/order/controller.js'

export async function form({record, user}, consume) {
  const facade = makeOrderFacade({
    orderStore: {getOrder: async () => record},
    userStore: {getUser: async () => user},
  })
  const controller = makeOrderController(facade, record.id)
  await controller.initialize()
  facade.presentation.subscribe(consume)
  return controller.change
}

export async function list({records, user}, consume) {
  let update
  const facade = makeOrderListFacade({
    orderStore: {listOrders: async () => ({list: records, total: records.length})},
    userStore: {getUsers: async () => [user]},
    orderEvents: {on: (_, handler) => { update = handler }},
  })
  await facade.render({pageSize: records.length})
  facade.presentation.subscribe(consume)
  return update
}
