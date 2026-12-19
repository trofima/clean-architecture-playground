import {
  UserStoreError,
  type RequestOptions,
  type UserRecord,
  type UserStore,
} from '@clean-architecture-playground/core'
import {BACKEND_URL, send} from './backend'

export class HttpUserStore implements UserStore {
  readonly #url: string

  constructor(baseUrl = BACKEND_URL) {
    this.#url = `${baseUrl}/users`
  }

  getUser(id: string, {signal}: RequestOptions = {}) {
    return send<UserRecord>(`${this.#url}/${encodeURIComponent(id)}`, {method: 'GET'}, UserStoreError, signal)
  }

  getUsers(ids: string[], {signal}: RequestOptions = {}) {
    const params = new URLSearchParams({ids: ids.join(',')})
    return send<UserRecord[]>(`${this.#url}?${params}`, {method: 'GET'}, UserStoreError, signal)
  }
}
