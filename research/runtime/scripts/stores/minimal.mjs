import {Atom} from '@borshch/utilities'
import {Order} from '../../../../packages/core/src/order/order.js'
import {OrderPresentation} from '../../../../packages/core/src/order/order-presentation.js'
import {makeChangeOrderField} from '../../../../packages/core/src/order/use-cases/change-order-field.js'
import {OrderList} from '../../../../packages/core/src/order-list/order-list.js'
import {OrderListPresentation} from '../../../../packages/core/src/order-list/order-list-presentation.js'
import {makeUpdateOrderInList} from '../../../../packages/core/src/order-list/use-cases/update-order-in-list.js'

// Initialize from trusted fixtures before subscribing. As in production,
// the Atom's reset state is empty, so it never pins the first loaded page.
export function openForm({record, user}, consume) {
  const order = Atom.of(Order.make())
  order.update(Order.setLoaded, {orderRecord: record, userRecord: user})
  const api = {
    presentation: order.view(OrderPresentation.fromOrder),
    changeField: makeChangeOrderField({order}),
  }
  const controller = {
    change: ({target: {name, value}}) => api.changeField(name, value),
  }
  api.presentation.subscribe(consume)
  return {api, controller, update: controller.change}
}

export function openList({records, user}, consume) {
  const orderList = Atom.of(OrderList.make({limit: records.length}))
  orderList.update(OrderList.refresh, {page: {list: records, total: records.length}, users: [user]})
  const api = {
    presentation: orderList.view(OrderListPresentation.fromOrderList),
    applySaved: makeUpdateOrderInList({orderList}),
  }
  api.presentation.subscribe(consume)
  return {api, update: api.applySaved}
}

export const form = (data, consume) => openForm(data, consume).update
export const list = (data, consume) => openList(data, consume).update
