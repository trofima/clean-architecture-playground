import {createContext} from '@lit/context'
import type {ShopApi} from './api/shop-api.js'
import type {Notifier} from './services/notifier.js'
import type {OrderEvents} from './services/order-events.js'
import type {OrderNavigation} from './services/router.js'

// Everything pages depend on, provided by <app-root> to the elements below it
export interface Services {
  api: ShopApi
  navigation: OrderNavigation
  notifier: Notifier
  orderEvents: OrderEvents
}

export const servicesContext = createContext<Services>(Symbol('services'))
