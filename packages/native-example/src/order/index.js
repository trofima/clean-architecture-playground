import {LitElement} from 'lit'
import {FacadeController} from '../common/facade-controller.js'
import {OrderController} from './controller.js'
import {presentOrder} from './presenter.js'
import {orderStyles, renderOrder} from './view.js'

export class Order extends LitElement {
  static properties = {
    orderManagement: {attribute: false},
    orderId: {attribute: 'order-id'},
  }

  static styles = orderStyles

  render() {
    return renderOrder(this.#order.viewModel, this.#order.controller)
  }

  #order = new FacadeController(this, {
    make: () => this.orderManagement.makeOrder(),
    present: presentOrder,
    control: (order) => OrderController(order, this.orderId),
  })
}

customElements.define('app-order', Order)

export default Order
