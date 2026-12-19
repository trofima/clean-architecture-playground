import {OrderStoreError} from '@clean-architecture-playground/core'
import {fetchJson} from './fetch-json.js'

// Implements the core OrderStore over the dummy backend's REST API, with the given fetch
export class HttpOrderStore {
  constructor(fetch, url = '/api') {
    this.#fetch = fetch
    this.#url = `${url}/orders`
  }

  getOrder(id, {signal} = {}) {
    return this.#request(this.#orderUrl(id), {signal})
  }

  listOrders({offset, limit}, {signal} = {}) {
    return this.#request(`${this.#url}?${new URLSearchParams({offset, limit})}`, {signal})
  }

  // The backend answers with the saved order, but core asks only whether it is saved
  async saveOrder(order) {
    await this.#request(this.#orderUrl(order.id), {method: 'PUT', body: order})
  }

  async removeOrder(id) {
    await this.#request(this.#orderUrl(id), {method: 'DELETE'})
  }

  #request(url, options) {
    return fetchJson(this.#fetch, url, {...options, StoreError: OrderStoreError})
  }

  #orderUrl(id) {
    return `${this.#url}/${encodeURIComponent(id)}`
  }

  #fetch
  #url
}
