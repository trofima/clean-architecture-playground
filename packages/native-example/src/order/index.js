import {LitElement} from 'lit'
import {SignalWatcher} from '@lit-labs/signals'
import {IntegrationController} from '../common/integration-controller.js'
import {presentOrder} from './presenter.js'
import {orderStyles, renderOrder} from './view.js'

export class Order extends SignalWatcher(LitElement) {
  static properties = {
    orderManagement: {attribute: false},
    orderId: {attribute: 'order-id'},
  }

  static styles = orderStyles

  render() {
    const {controller} = this.#integration
    return renderOrder(this.#integration.viewModel, {
      change: (name, value) => controller.change(name, value),
      close: () => controller.close(),
      save: () => controller.save(),
    })
  }

  // Created on connect, when the host already has its order id
  #integration = new IntegrationController(this, () => {
    const order = this.orderManagement.makeOrder()

    return {
      controller: {
        initialize: () => order.render(this.orderId),
        change: (name, value) => order.changeField(name, value),
        close: () => order.close(),
        save: () => order.save(),
      },
      presentation: order.presentation,
      present: presentOrder,
      dispose: () => order.dispose(),
    }
  })
}

customElements.define('app-order', Order)

export default Order
