import {LitElement} from 'lit'
import {FacadeController} from '../common/facade-controller.js'
import {makeOrderController} from './controller.js'
import {presentOrder} from './presenter.js'
import {orderStyles, renderOrder} from './view.js'

export class Order extends LitElement {
  static properties = {
    orderManagement: {attribute: false},
    navigator: {attribute: false},
    orderId: {attribute: 'order-id'},
  }

  static styles = orderStyles

  // Leaving the order any way (back button, browser back/forward, links) asks to confirm unsaved changes
  connectedCallback() {
    super.connectedCallback()
    this.#releaseLeaving = this.navigator.guardLeaving(this.#order.controller.confirmLeaving)
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.#releaseLeaving()
  }

  render() {
    return renderOrder(this.#order.viewModel, this.#order.controller)
  }

  #order = new FacadeController(this, {
    make: () => this.orderManagement.makeOrder(),
    present: presentOrder,
    control: (order) => makeOrderController(order, this.orderId),
  })

  #releaseLeaving
}

customElements.define('app-order', Order)

export default Order
