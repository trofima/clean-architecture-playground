import {SvelteSet} from 'svelte/reactivity'
import {ApiError, toApiError} from '#lib/api/api-error.ts'
import {type OrderListItem, listOrders, removeOrder} from '#lib/api/orders.ts'
import type {OrderRecord} from '#lib/api/schemas.ts'
import type {Confirmation} from '#lib/notifications/confirmation.svelte.ts'
import type {Toasts} from '#lib/notifications/toasts.svelte.ts'

export const defaultPageSize = 5

// The order list lives as long as the app, not as its page: while an order is open it keeps its orders and follows
// the orders saved there, so coming back shows the list as it was left, without loading it again.
export class OrderList {
  orders = $state.raw<OrderListItem[]>([])
  total = $state(0)
  loading = $state(false)
  // Shown instead of the list, when it has no orders to show: otherwise failures are notified
  error = $state.raw<ApiError>()
  // The orders being removed
  readonly updating = new SvelteSet<string>()
  readonly pageSize: number

  #toasts: Toasts
  #confirmation: Confirmation
  #lifetime = new AbortController()
  #request?: AbortController
  #rendering?: Promise<void>

  constructor({toasts, confirmation, pageSize = defaultPageSize}: {toasts: Toasts, confirmation: Confirmation, pageSize?: number}) {
    if (!Number.isInteger(pageSize) || pageSize < 1) throw new RangeError('Page size must be a positive integer')
    this.#toasts = toasts
    this.#confirmation = confirmation
    this.pageSize = pageSize
  }

  get page() {
    return Math.ceil(this.orders.length / this.pageSize)
  }

  get totalPages() {
    return Math.ceil(this.total / this.pageSize)
  }

  get hasMore() {
    return this.orders.length < this.total
  }

  // Whether more orders can be loaded now. Still true after loading more failed, so loading again retries.
  get canLoadMore() {
    return this.hasMore && !this.loading && !this.error
  }

  // Loads the first page on the first call only: later calls resolve to that loading
  renderOnce() {
    return this.#rendering ??= this.refresh()
  }

  // Loads again all the orders shown (a page at least), dropping any loading under way
  refresh() {
    this.#request?.abort()
    return this.#load({offset: 0, limit: Math.max(this.orders.length, this.pageSize)}, (list) => list)
  }

  // Loads the page after the orders shown. Does nothing while the list is loading.
  async loadMore() {
    if (this.loading) return
    await this.#load({offset: this.orders.length, limit: this.pageSize}, (list) => [...this.orders, ...list])
  }

  isListed(id: string) {
    return this.orders.some((order) => order.id === id)
  }

  // Asks to confirm first. The order stays shown as being updated until the backend has removed it.
  async remove(id: string) {
    if (!this.isListed(id) || this.updating.has(id)) return
    try {
      const confirmed = await this.#confirmation.ask('Are you sure you want to remove this order?', {type: 'danger'})
      // The list may have been loaded again meanwhile, without it
      if (!confirmed || !this.isListed(id)) return
      this.updating.add(id)
      await removeOrder(id)
      if (!this.isListed(id)) return
      this.orders = this.orders.filter((order) => order.id !== id)
      this.total -= 1
    } catch (error) {
      this.#toasts.error(toApiError(error).message)
    } finally {
      this.updating.delete(id)
    }
  }

  // Shows the saved statuses of an order saved elsewhere, unless it is being removed
  applySaved({id, paymentStatus, fulfillmentStatus}: Pick<OrderRecord, 'id' | 'paymentStatus' | 'fulfillmentStatus'>) {
    if (!this.isListed(id) || this.updating.has(id)) return
    this.orders = this.orders.map((order) => order.id === id ? {...order, paymentStatus, fulfillmentStatus} : order)
  }

  // Drops any loading under way: its result is not shown
  dispose() {
    this.#lifetime.abort()
  }

  async #load(query: {offset: number, limit: number}, merge: (list: OrderListItem[]) => OrderListItem[]) {
    const request = this.#request = new AbortController()
    const signal = AbortSignal.any([this.#lifetime.signal, request.signal])
    const hadOrders = this.orders.length > 0
    this.loading = true
    this.error = undefined
    try {
      const {list, total} = await listOrders(query, {signal})
      signal.throwIfAborted()
      this.orders = merge(list)
      this.total = total
    } catch (error) {
      if (signal.aborted) return
      if (hadOrders) this.#toasts.error(toApiError(error).message)
      else this.error = toApiError(error)
    } finally {
      if (!signal.aborted) this.loading = false
    }
  }
}
