import type {QueryClient} from '@tanstack/query-core'
import {
  OrderStoreError,
  type OrderPage,
  type OrderQuery,
  type OrderRecord,
  type OrderStore,
  type RequestOptions,
} from '@clean-architecture-playground/core'
import {BACKEND_URL, send} from './backend'

const orderKey = (id: string) => ['order', id] as const
const orderPageKey = ({offset, limit}: OrderQuery) => ['order-page', {offset, limit}] as const

export class HttpOrderStore implements OrderStore {
  readonly #queryClient: QueryClient
  readonly #url: string

  constructor(queryClient: QueryClient, baseUrl = BACKEND_URL) {
    this.#queryClient = queryClient
    this.#url = `${baseUrl}/orders`
  }

  // Cached: reopening an order shows it without a request
  getOrder(id: string, {signal}: RequestOptions = {}) {
    return this.#queryClient.query({
      queryKey: orderKey(id),
      queryFn: () => send<OrderRecord>(this.#orderUrl(id), {signal}, OrderStoreError),
    })
  }

  // Never served from the cache: core asks for a page to load or to refresh it
  listOrders(query: OrderQuery, {signal}: RequestOptions = {}) {
    const params = new URLSearchParams({offset: String(query.offset), limit: String(query.limit)})
    return this.#queryClient.query({
      queryKey: orderPageKey(query),
      queryFn: () => send<OrderPage>(`${this.#url}?${params}`, {signal}, OrderStoreError),
      staleTime: 0,
    })
  }

  // Cached as saved: reopening the order shows what the backend made of it, such as its updated date
  async saveOrder(order: OrderRecord) {
    const saved = await send<OrderRecord>(this.#orderUrl(order.id), {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(order),
    }, OrderStoreError)
    this.#queryClient.setQueryData(orderKey(order.id), saved)
    return saved
  }

  async removeOrder(id: string) {
    await send(this.#orderUrl(id), {method: 'DELETE'}, OrderStoreError)
    this.#queryClient.removeQueries({queryKey: orderKey(id), exact: true})
  }

  #orderUrl(id: string) {
    return `${this.#url}/${encodeURIComponent(id)}`
  }
}
