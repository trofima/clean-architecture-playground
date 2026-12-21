import type {ReactiveController, ReactiveControllerHost} from 'lit'
import {toErrorInfo, type ErrorInfo} from '../api/api-error.js'
import type {FulfillmentStatus, OrderRecord, PaymentStatus, User} from '../api/types.js'
import type {Services} from '../context.js'

export interface ListedOrder {
  id: string
  createdDate: string
  userName?: string
  sum: number
  paymentStatus: PaymentStatus
  fulfillmentStatus: FulfillmentStatus
  // Being removed: it can't be opened, removed or updated meanwhile
  updating: boolean
}

export interface OrderListState {
  orders: ListedOrder[]
  total: number
  // How many orders of the server's list are loaded: where the next page starts
  offset: number
  pageSize: number
  // Which load is running: of a list showing no orders, of more orders or a refresh of the shown ones
  loading?: 'list' | 'more' | 'refresh'
  // Shown only while there are no orders to show: otherwise failures are notified
  error?: ErrorInfo
}

export const defaultPageSize = 5

const toListedOrder = (users: User[]) => ({id, createdDate, user, sum, paymentStatus, fulfillmentStatus}: OrderRecord): ListedOrder => ({
  id, createdDate, sum, paymentStatus, fulfillmentStatus,
  userName: users.find(({id: userId}) => userId === user)?.name,
  updating: false,
})

// Loads the order list page by page while its host is connected, and keeps it in sync with saved and removed orders
export class OrderListController implements ReactiveController {
  readonly #host: ReactiveControllerHost
  readonly #services: () => Services
  readonly #pageSize: number
  #state: OrderListState
  #lifetime = new AbortController()
  #loading?: AbortController
  #stopListening?: () => void

  constructor(host: ReactiveControllerHost, services: () => Services, {pageSize = defaultPageSize} = {}) {
    this.#host = host
    this.#services = services
    this.#pageSize = pageSize
    this.#state = this.#initialState()
    host.addController(this)
  }

  get state(): OrderListState {
    return this.#state
  }

  get page() {
    return Math.ceil(this.#state.offset / this.#state.pageSize)
  }

  get hasMore() {
    return this.#state.orders.length < this.#state.total
  }

  // A failed load of more orders may be retried: its failure is notified, not kept
  get canLoadMore() {
    return this.hasMore && !this.#state.loading && !this.#state.error
  }

  hostConnected() {
    this.#lifetime = new AbortController()
    this.#state = this.#initialState()
    this.#stopListening = this.#services().orderEvents.onOrderSaved(({order}) => this.#showSaved(order))
    void this.refresh()
  }

  hostDisconnected() {
    this.#lifetime.abort()
    this.#stopListening?.()
  }

  // Reloads all loaded orders (at least a page), dropping a load in progress
  refresh() {
    return this.#load({refresh: true})
  }

  // Loads the next page; ignored unless more can be loaded
  loadMore() {
    if (!this.canLoadMore) return Promise.resolve()
    return this.#load({refresh: false})
  }

  async open(id: string) {
    if (!this.#isAvailable(id)) return
    const {navigation, notifier} = this.#services()
    try {
      await navigation.openOrder(id)
    } catch (error) {
      void notifier.showError(toErrorInfo(error).message)
    }
  }

  async remove(id: string) {
    if (!this.#isAvailable(id)) return
    const {api, notifier} = this.#services()
    try {
      const confirmed = await notifier.confirm('Are you sure you want to remove this order?', {variant: 'danger'})
      // The list may have been reloaded while asking
      if (!confirmed || !this.#isListed(id)) return
      this.#setUpdating(id, true)
      await api.removeOrder(id)
      if (this.#isListed(id)) this.#update({
        orders: this.#state.orders.filter((order) => order.id !== id),
        offset: this.#state.offset - 1,
        total: this.#state.total - 1,
      })
    } catch (error) {
      if (this.#isListed(id)) this.#setUpdating(id, false)
      void notifier.showError(toErrorInfo(error).message)
    }
  }

  async #load({refresh}: {refresh: boolean}) {
    if (refresh) this.#loading?.abort()
    const loading = this.#loading = new AbortController()
    const signal = AbortSignal.any([this.#lifetime.signal, loading.signal])
    const {api, notifier} = this.#services()
    // Refreshing a list that shows no orders loads it anew
    const before = this.#update({
      loading: !refresh ? 'more' : this.#state.orders.length ? 'refresh' : 'list',
      error: undefined,
    })
    const query = refresh
      ? {offset: 0, limit: Math.max(before.offset, before.pageSize)}
      : {offset: before.offset, limit: before.pageSize}

    try {
      const page = await api.listOrders(query, {signal})
      signal.throwIfAborted()
      const userIds = [...new Set(page.list.map(({user}) => user))]
      const users = userIds.length ? await api.getUsers(userIds, {signal}) : []
      signal.throwIfAborted()
      const orders = page.list.map(toListedOrder(users))
      this.#update(refresh
        ? {orders, offset: orders.length, total: page.total, loading: undefined}
        : {
          orders: [...this.#state.orders, ...orders],
          offset: this.#state.offset + orders.length,
          total: page.total,
          loading: undefined,
        })
    } catch (error) {
      // Superseded by a refresh or the host is gone: nobody waits for this result
      if (signal.aborted) return
      const info = toErrorInfo(error)
      this.#update({loading: undefined, error: this.#state.orders.length ? undefined : info})
      if (before.orders.length) void notifier.showError(info.message)
    }
  }

  #showSaved({id, paymentStatus, fulfillmentStatus}: OrderRecord) {
    if (!this.#isAvailable(id)) return
    this.#update({
      orders: this.#state.orders.map((order) => order.id === id ? {...order, paymentStatus, fulfillmentStatus} : order),
    })
  }

  #setUpdating(id: string, updating: boolean) {
    this.#update({orders: this.#state.orders.map((order) => order.id === id ? {...order, updating} : order)})
  }

  #isListed(id: string) {
    return this.#state.orders.some((order) => order.id === id)
  }

  #isAvailable(id: string) {
    return this.#state.orders.some((order) => order.id === id && !order.updating)
  }

  #update(changes: Partial<OrderListState>) {
    this.#state = {...this.#state, ...changes}
    this.#host.requestUpdate()
    return this.#state
  }

  #initialState(): OrderListState {
    return {orders: [], total: 0, offset: 0, pageSize: this.#pageSize, loading: undefined}
  }
}
