import {
  OrderStoreError,
  type OrderPage,
  type OrderQuery,
  type OrderRecord,
  type OrderStore,
  type RequestOptions,
} from '@clean-architecture-playground/core'
import {BACKEND_URL, send} from './backend'

export class HttpOrderStore implements OrderStore {
  readonly #url: string

  constructor(baseUrl = BACKEND_URL) {
    this.#url = `${baseUrl}/orders`
  }

  getOrder(id: string, {signal}: RequestOptions = {}) {
    return send<OrderRecord>(this.#orderUrl(id), {method: 'GET'}, OrderStoreError, signal)
  }

  listOrders({offset, limit}: OrderQuery, {signal}: RequestOptions = {}) {
    const params = new URLSearchParams({offset: String(offset), limit: String(limit)})
    return send<OrderPage>(`${this.#url}?${params}`, {method: 'GET'}, OrderStoreError, signal)
  }

  async saveOrder(order: OrderRecord) {
    await send<unknown>(
      this.#orderUrl(order.id),
      {
        method: 'PUT',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(order),
      },
      OrderStoreError,
    )
  }

  async removeOrder(id: string) {
    await send<unknown>(this.#orderUrl(id), {method: 'DELETE'}, OrderStoreError)
  }

  #orderUrl(id: string) {
    return `${this.#url}/${encodeURIComponent(id)}`
  }
}
