import {ApiError} from './api-error.js'
import type {OrderRecord, PageQuery, RequestOptions, ShopBackend} from './types.js'

interface Request extends RequestOptions {
  method?: 'GET' | 'PUT' | 'DELETE'
  body?: unknown
}

// The server over HTTP: the dummy backend's REST API, under /api (proxied to it by the dev server)
export class HttpBackend implements ShopBackend {
  readonly #baseUrl: string

  constructor({baseUrl = '/api'} = {}) {
    this.#baseUrl = baseUrl
  }

  listOrders({offset, limit}: PageQuery, {signal}: RequestOptions = {}) {
    return this.#request(`/orders?${new URLSearchParams({offset: String(offset), limit: String(limit)})}`, {signal})
  }

  getOrder(id: string, {signal}: RequestOptions = {}) {
    return this.#request(`/orders/${encodeURIComponent(id)}`, {signal})
  }

  saveOrder(order: OrderRecord) {
    return this.#request(`/orders/${encodeURIComponent(order.id)}`, {method: 'PUT', body: order})
  }

  removeOrder(id: string) {
    return this.#request(`/orders/${encodeURIComponent(id)}`, {method: 'DELETE'})
  }

  getUser(id: string, {signal}: RequestOptions = {}) {
    return this.#request(`/users/${encodeURIComponent(id)}`, {signal})
  }

  getUsers(ids: string[], {signal}: RequestOptions = {}) {
    return this.#request(`/users?${new URLSearchParams({ids: ids.join(',')})}`, {signal})
  }

  // Answers with the JSON body, if any. A failure is an ApiError, as the server tells it ({message, code}) or the network does;
  // an aborted request fails with the abort reason, as fetch does
  async #request(path: string, {method = 'GET', body, signal}: Request): Promise<unknown> {
    const response = await fetch(`${this.#baseUrl}${path}`, {
      method,
      signal,
      headers: body === undefined ? undefined : {'Content-Type': 'application/json'},
      body: JSON.stringify(body),
    }).catch((error: unknown) => {
      throw signal?.aborted ? error : new ApiError('The server is unreachable', 'unreachable')
    })
    if (response.ok) return response.status === 204 ? undefined : response.json()
    // A failure may come from the dev proxy, when the server is down, not as JSON
    const failure: Partial<{message: string; code: string}> | undefined = await response.json().catch(() => undefined)
    throw failure?.message
      ? new ApiError(failure.message, failure.code)
      : new ApiError(`The server failed with ${response.status} ${response.statusText}`.trim(), 'server-failure')
  }
}
