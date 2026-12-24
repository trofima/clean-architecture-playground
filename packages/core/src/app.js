import {EventEmitter} from '@borshch/utilities'
import {makeOrderFacade} from './order/order-facade.js'
import {makeOrderListFacade} from './order-list/order-list-facade.js'

export const makeOrderManagement = ({orderStore, userStore, navigator, notifier, prompter}) => {
  const orderEvents = new EventEmitter()

  return {
    makeOrder: () => makeOrderFacade({orderStore, userStore, navigator, notifier, prompter, orderEvents}),
    makeOrderList: () => makeOrderListFacade({orderStore, userStore, navigator, notifier, prompter, orderEvents}),
  }
}
