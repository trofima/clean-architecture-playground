import './order-list/index.js'
import './order/index.js'
import {appNavigator} from './dependencies/navigator.js'
import {createScrollPreserver} from './common/preserve-scroll.js'

export class App extends HTMLElement {
  connectedCallback() {
    this.#listWrapper = document.createElement('div')
    this.#orderList = document.createElement('app-order-list')
    this.#orderList.orderManagement = this.orderManagement
    this.#listWrapper.append(this.#orderList)

    this.#orderHost = document.createElement('div')
    this.replaceChildren(this.#listWrapper, this.#orderHost)

    this.#scrollPreserver = createScrollPreserver()
    this.#unsubscribe = appNavigator.subscribe((route) => this.#renderRoute(route))
  }

  disconnectedCallback() {
    this.#unsubscribe?.()
    this.#unsubscribe = undefined
  }

  #renderRoute(route) {
    const isOrderOpen = route.pathname === '/order'
    const orderId = route.query.id ?? ''

    if (typeof document !== 'undefined')
      document.title = isOrderOpen
        ? `Order #${orderId} — Native Example`
        : 'Order List — Native Example'

    this.#scrollPreserver.beforeUpdate(isOrderOpen)

    // The list stays mounted while an order is open, so it keeps its state and receives order updates
    this.#listWrapper.hidden = isOrderOpen

    if (isOrderOpen) {
      if (this.#activeOrderId !== orderId) {
        const orderElement = document.createElement('app-order')
        orderElement.orderManagement = this.orderManagement
        orderElement.setAttribute('order-id', orderId)
        this.#orderHost.replaceChildren(orderElement)
        this.#activeOrderId = orderId
      }
    } else if (this.#activeOrderId !== undefined) {
      this.#orderHost.replaceChildren()
      this.#activeOrderId = undefined
    }

    this.#scrollPreserver.afterUpdate(isOrderOpen)
  }

  #listWrapper
  #orderList
  #orderHost
  #scrollPreserver
  #unsubscribe
  #activeOrderId
}

customElements.define('app-root', App)

export default App
