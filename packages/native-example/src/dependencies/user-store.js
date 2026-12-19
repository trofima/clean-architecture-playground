import {UserStoreError} from '@clean-architecture-playground/core'
import {fetchJson} from './fetch-json.js'

// Implements the core UserStore over the dummy backend's REST API, with the given fetch
export class HttpUserStore {
  constructor(fetch, url = '/api') {
    this.#fetch = fetch
    this.#url = `${url}/users`
  }

  getUser(id, {signal} = {}) {
    return fetchJson(this.#fetch, `${this.#url}/${encodeURIComponent(id)}`, {signal, StoreError: UserStoreError})
  }

  getUsers(ids, {signal} = {}) {
    return fetchJson(this.#fetch, `${this.#url}?${new URLSearchParams({ids: ids.join(',')})}`, {signal, StoreError: UserStoreError})
  }

  #fetch
  #url
}
