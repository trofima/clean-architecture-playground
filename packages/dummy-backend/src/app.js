import {makeListOrders} from './order/use-cases/list-orders.js'
import {makeGetOrder} from './order/use-cases/get-order.js'
import {makeSaveOrder} from './order/use-cases/save-order.js'
import {makeRemoveOrder} from './order/use-cases/remove-order.js'
import {makeGetUser} from './user/use-cases/get-user.js'
import {makeGetUsers} from './user/use-cases/get-users.js'

// The backend's use cases, over its dependencies:
// - orderStore: listOrders({offset, limit}) → {list, total}, findOrder(id) → order | undefined,
//   saveOrder(order), removeOrder(id) → whether there was one to remove
// - userStore: findUser(id) → user | undefined, findUsers(ids) → the users found, unknown ids skipped
// - clock: now() → the current time as an ISO date
// - presenter: the output boundary, which each use case presents its outcome through (see each use case)
export const makeDummyBackend = ({orderStore, userStore, clock, presenter}) => ({
  listOrders: makeListOrders({orderStore, presenter}),
  getOrder: makeGetOrder({orderStore, presenter}),
  saveOrder: makeSaveOrder({orderStore, clock, presenter}),
  removeOrder: makeRemoveOrder({orderStore, presenter}),
  getUser: makeGetUser({userStore, presenter}),
  getUsers: makeGetUsers({userStore, presenter}),
})
