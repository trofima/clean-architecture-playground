import {EventEmitter} from '@borshch/utilities'
import {makeOrderFacade} from './order/order-facade.js'
import {makeOrderListFacade} from './order-list/order-list-facade.js'

export const makeOrderManagement = (dependencies) => {
  const orderEvents = new EventEmitter()

  return {
    makeOrder: () => makeOrderFacade({...dependencies, orderEvents}),
    makeOrderList: () => makeOrderListFacade({...dependencies, orderEvents}),
  }
}
