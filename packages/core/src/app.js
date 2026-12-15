import {EventEmitter} from '@borshch/utilities'
import {OrderFacade} from './order/order-facade.js'
import {OrderListFacade} from './order-list/order-list-facade.js'

export const OrderManagement = (dependencies) => {
  const orderEvents = new EventEmitter()

  return {
    makeOrder: () => OrderFacade({...dependencies, orderEvents}),
    makeOrderList: () => OrderListFacade({...dependencies, orderEvents}),
  }
}
