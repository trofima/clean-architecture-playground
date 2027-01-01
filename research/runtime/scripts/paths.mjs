import {Atom} from '@borshch/utilities'
import {OrderRecordStub, UserRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {Order} from '../../../packages/core/src/order/order.js'
import {OrderPresentation} from '../../../packages/core/src/order/order-presentation.js'
import {makeOrderFacade} from '../../../packages/core/src/order/order-facade.js'
import {makeChangeOrderField} from '../../../packages/core/src/order/use-cases/change-order-field.js'
import {makeOrderController} from '../../../packages/native-example/src/order/controller.js'
import {presentOrder} from '../../../packages/native-example/src/order/presenter.js'
import {OrderList} from '../../../packages/core/src/order-list/order-list.js'
import {OrderListPresentation} from '../../../packages/core/src/order-list/order-list-presentation.js'
import {makeOrderListFacade} from '../../../packages/core/src/order-list/order-list-facade.js'

export const sizes = [10, 100, 1000, 10000]
export const paths = ['entity', 'direct', 'atom', 'view', 'useCase', 'facade', 'controller',
  'directUI', 'controllerUI', ...sizes.flatMap(size => ['direct-' + size, 'event-' + size])]

const orderRecord = OrderRecordStub.make({sum: 123.45})
const userRecord = UserRecordStub.make()
const inputs = ['New address', '', '   ', orderRecord.shippingAddress].map(value =>
  ({target: {name: 'shippingAddress', value}}))

async function form(path, consume) {
  const receive = path.endsWith('UI') ? model => consume(presentOrder(model)) : consume
  const project = state => receive(OrderPresentation.fromOrder(state))
  let state = Order.setLoaded(Order.make(), {orderRecord, userRecord})
  if (path === 'entity' || path.startsWith('direct')) {
    const deliver = path === 'entity' ? consume : project
    return ({target}) => {
      state = Order.updateField(state, target)
      deliver(state)
    }
  }
  if (path === 'facade' || path.startsWith('controller')) {
    const facade = makeOrderFacade({
      orderStore: {getOrder: async () => orderRecord},
      userStore: {getUser: async () => userRecord},
    })
    const controller = makeOrderController(facade, orderRecord.id)
    await controller.initialize()
    facade.presentation.subscribe(receive)
    if (path === 'facade') return ({target}) => facade.changeField(target.name, target.value)
    return controller.change
  }
  const order = Atom.of(state)
  if (path === 'atom') order.subscribe(project)
  else order.view(OrderPresentation.fromOrder).subscribe(receive)
  if (path === 'useCase') {
    const change = makeChangeOrderField({order})
    return ({target}) => change(target.name, target.value)
  }
  return ({target}) => order.update(Order.updateField, target)
}

async function list(path, size, consume) {
  const page = {total: size, list: Array.from({length: size}, (_, i) => OrderRecordStub.make({id: String(i)}))}
  const saved = ['paid', 'unpaid'].map(paymentStatus => ({...page.list[size / 2], paymentStatus}))
  let change
  if (path === 'event') {
    const facade = makeOrderListFacade({
      orderStore: {listOrders: async () => page},
      userStore: {getUsers: async () => [userRecord]},
      orderEvents: {on: (_, handler) => { change = handler }},
    })
    await facade.render({pageSize: size})
    facade.presentation.subscribe(consume)
  } else {
    let state = OrderList.refresh(OrderList.make({limit: size}), {page, users: [userRecord]})
    change = ({id, paymentStatus, fulfillmentStatus}) => {
      if (!OrderList.hasOrder(state, id) || OrderList.isOrderUpdating(state, id)) return
      state = OrderList.updateOrder(state, {id, updates: {paymentStatus, fulfillmentStatus}})
      consume(OrderListPresentation.fromOrderList(state))
    }
  }
  let i = 0
  return () => change(saved[i++ % saved.length])
}

export async function makeTask(name, consume) {
  const [path, size] = name.split('-')
  if (size) return list(path, Number(size), consume)
  const change = await form(path, consume)
  let i = 0
  return () => change(inputs[i++ % inputs.length])
}
