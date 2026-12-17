import {LitElement} from 'lit'
import {SignalWatcher} from '@lit-labs/signals'
import {IntegrationController} from '../common/integration-controller.js'
import {onVisible} from '../common/on-visible.js'
import {presentOrderList} from './presenter.js'
import {orderListStyles, renderOrderList} from './view.js'

export class OrderList extends SignalWatcher(LitElement) {
  static properties = {
    orderManagement: {attribute: false},
  }

  static styles = orderListStyles

  disconnectedCallback() {
    super.disconnectedCallback()
    this.#observeLoadMore(undefined)
  }

  render() {
    const {controller} = this.#integration
    return renderOrderList(this.#integration.viewModel, {
      refresh: () => controller.refresh(),
      open: (id) => controller.open(id),
      remove: (id) => controller.remove(id),
      observeLoadMore: this.#observeLoadMore,
    })
  }

  // The trigger is re-created after every page load, so the next page loads as long as it stays in view
  #observeLoadMore = (trigger) => {
    this.#stopObservingLoadMore?.()
    this.#stopObservingLoadMore = trigger && onVisible(trigger, () => this.#integration.controller.loadMore())
  }

  #integration = new IntegrationController(this, () => {
    const orderList = this.orderManagement.makeOrderList()

    return {
      controller: {
        initialize: () => orderList.render(),
        refresh: () => orderList.update({refresh: true}),
        loadMore: () => orderList.update(),
        remove: (id) => orderList.removeOrder(id),
        open: (id) => orderList.openOrder(id),
      },
      presentation: orderList.presentation,
      present: presentOrderList,
      dispose: () => orderList.dispose(),
    }
  })

  #stopObservingLoadMore
}

customElements.define('app-order-list', OrderList)

export default OrderList
