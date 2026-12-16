import {useIntegration} from '../common/integration.js'
import {onVisible} from '../common/on-visible.js'
import {presentOrderList} from './presenter.js'
import {renderErrorView, renderOrderListItems, renderOrderListShell} from './view.js'

export class OrderList extends HTMLElement {
  connectedCallback() {
    if (!this.shadowRoot) this.attachShadow({mode: 'open'})
    this.shadowRoot.innerHTML = renderOrderListShell()

    const {viewModel, controller} = useIntegration(() => this.#makeIntegration())
    this.#controller = controller

    this.shadowRoot.querySelector('#refresh').addEventListener('click', () => this.#controller.refresh())
    const listContent = this.shadowRoot.querySelector('#list-content')
    listContent.addEventListener('click', this.#handleListClick)
    listContent.addEventListener('keydown', this.#handleListKeydown)

    this.#unsubscribe = viewModel.subscribe((model) => this.#render(model))
  }

  disconnectedCallback() {
    this.#stopObservingLoadMore?.()
    this.#stopObservingLoadMore = undefined
    this.#unsubscribe?.()
    this.#unsubscribe = undefined
  }

  #makeIntegration() {
    const orderList = this.orderManagement.makeOrderList()

    const controller = {
      initialize: () => orderList.render(),
      refresh: () => orderList.update({refresh: true}),
      loadMore: () => orderList.update(),
      remove: (id) => orderList.removeOrder(id),
      open: (id) => orderList.openOrder(id),
    }

    return {
      controller,
      presentation: orderList.presentation,
      present: presentOrderList,
      dispose: () => orderList.dispose(),
    }
  }

  #render(viewModel) {
    this.#isSkeleton = viewModel.isSkeleton

    const refreshButton = this.shadowRoot.querySelector('#refresh')
    refreshButton.disabled = viewModel.loading
    refreshButton.textContent = viewModel.loading ? 'Refreshing...' : 'Refresh orders'

    this.shadowRoot.querySelector('#total-count').textContent = String(viewModel.total)

    const listContent = this.shadowRoot.querySelector('#list-content')
    listContent.innerHTML = viewModel.error
      ? renderErrorView(viewModel.error)
      : renderOrderListItems(viewModel.list, viewModel.isSkeleton)

    this.#syncLoadMoreTrigger(viewModel.canLoadMore)
    this.shadowRoot.querySelector('#loading-more').hidden = !viewModel.isLoadingMore
  }

  #syncLoadMoreTrigger(canLoadMore) {
    this.#stopObservingLoadMore?.()
    this.#stopObservingLoadMore = undefined

    const slot = this.shadowRoot.querySelector('#load-more-slot')
    slot.innerHTML = ''
    if (!canLoadMore) return

    // Re-created after every page load, so it loads the next page as long as it stays in view
    const trigger = document.createElement('div')
    trigger.className = 'load-more-trigger'
    trigger.setAttribute('aria-hidden', 'true')
    slot.append(trigger)
    this.#stopObservingLoadMore = onVisible(trigger, () => this.#controller.loadMore())
  }

  #handleListClick = (event) => {
    if (this.#isSkeleton) return

    const deleteButton = event.target.closest('.delete-action')
    if (deleteButton) {
      event.stopPropagation()
      if (!deleteButton.disabled) this.#controller.remove(deleteButton.dataset.orderId)
      return
    }

    const orderItem = event.target.closest('.order-item')
    if (orderItem && !orderItem.classList.contains('skeleton'))
      this.#controller.open(orderItem.dataset.orderId)
  }

  #handleListKeydown = (event) => {
    if (this.#isSkeleton) return
    if (event.key !== 'Enter' && event.key !== ' ') return

    const orderItem = event.target.closest('.order-item')
    if (!orderItem || event.target.closest('.delete-action')) return

    event.preventDefault()
    this.#controller.open(orderItem.dataset.orderId)
  }

  #controller
  #unsubscribe
  #stopObservingLoadMore
  #isSkeleton = true
}

customElements.define('app-order-list', OrderList)

export default OrderList
