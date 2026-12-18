import {LitElement} from 'lit'
import {FacadeController} from '../common/facade-controller.js'
import {onVisible} from '../common/on-visible.js'
import {makeOrderListController} from './controller.js'
import {presentOrderList} from './presenter.js'
import {orderListStyles, renderOrderList} from './view.js'

export class OrderList extends LitElement {
  static properties = {
    orderManagement: {attribute: false},
  }

  static styles = orderListStyles

  disconnectedCallback() {
    super.disconnectedCallback()
    this.#observeLoadMore(undefined)
  }

  render() {
    return renderOrderList(this.#orderList.viewModel, this.#orderList.controller, this.#observeLoadMore)
  }

  // The trigger is re-created after every page load, so the next page loads as long as it stays in view
  #observeLoadMore = (trigger) => {
    this.#stopObservingLoadMore?.()
    this.#stopObservingLoadMore = trigger && onVisible(trigger, () => this.#orderList.controller.loadMore())
  }

  #orderList = new FacadeController(this, {
    make: () => this.orderManagement.makeOrderList(),
    present: presentOrderList,
    control: makeOrderListController,
  })

  #stopObservingLoadMore
}

customElements.define('app-order-list', OrderList)

export default OrderList
