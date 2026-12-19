import {UserStoreError} from '@clean-architecture-playground/core'
import {backendUrl, requestJson} from './backend.js'

// Core's user store over the dummy backend's HTTP API
export class HttpUserStore {
  constructor(fetch, url = backendUrl) {
    this.#fetch = fetch
    this.#url = `${url}/users`
  }

  getUser(id, {signal} = {}) {
    return this.#request(`${this.#url}/${encodeURIComponent(id)}`, {signal})
  }

  getUsers(ids, {signal} = {}) {
    return this.#request(`${this.#url}?${new URLSearchParams({ids: ids.join(',')})}`, {signal})
  }

  #request(url, options) {
    return requestJson(this.#fetch, url, {...options, StoreError: UserStoreError})
  }

  #fetch
  #url
}
