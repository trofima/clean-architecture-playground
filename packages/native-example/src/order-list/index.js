import {LitElement} from 'lit'
import {FacadeController} from '../common/facade-controller.js'
import {onEndReached} from '../common/on-end-reached.js'
import {makeOrderListController} from './controller.js'
import {presentOrderList} from './presenter.js'
import {orderListStyles, renderOrderList} from './view.js'

export class OrderList extends LitElement {
  static properties = {
    orderManagement: {attribute: false},
  }

  static styles = orderListStyles

  connectedCallback() {
    super.connectedCallback()
    this.#stopLoadingMoreOnEndReached = onEndReached(this, this.#loadingMore)
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.#stopLoadingMoreOnEndReached()
  }

  render() {
    return renderOrderList(this.#orderList.viewModel, this.#orderList.controller)
  }

  // Scrolling to the end loads more orders, when more can be loaded
  #loadingMore = {
    canLoad: () => this.#orderList.viewModel.canLoadMore,
    load: () => this.#orderList.controller.loadMore(),
  }

  #orderList = new FacadeController(this, {
    make: () => this.orderManagement.makeOrderList(),
    present: presentOrderList,
    control: makeOrderListController,
  })

  #stopLoadingMoreOnEndReached
}

customElements.define('app-order-list', OrderList)

export default OrderList
