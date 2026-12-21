import type {QueryClient} from '@tanstack/query-core'
import {
  UserStoreError,
  type RequestOptions,
  type UserRecord,
  type UserStore,
} from '@clean-architecture-playground/core'
import {BACKEND_URL, send} from './backend'

const userKey = (id: string) => ['user', id] as const
const usersKey = (ids: string[]) => ['users', ids] as const

export class HttpUserStore implements UserStore {
  readonly #queryClient: QueryClient
  readonly #url: string

  constructor(queryClient: QueryClient, baseUrl = BACKEND_URL) {
    this.#queryClient = queryClient
    this.#url = `${baseUrl}/users`
  }

  // Cached, and already there for users that came with a list page
  getUser(id: string, {signal}: RequestOptions = {}) {
    return this.#queryClient.query({
      queryKey: userKey(id),
      queryFn: () => send<UserRecord>(`${this.#url}/${encodeURIComponent(id)}`, {signal}, UserStoreError),
    })
  }

  // Fetched with every list page, as the page itself is; each user it brings is cached for getUser
  async getUsers(ids: string[], {signal}: RequestOptions = {}) {
    const params = new URLSearchParams({ids: ids.join(',')})
    const users = await this.#queryClient.query({
      queryKey: usersKey(ids),
      queryFn: () => send<UserRecord[]>(`${this.#url}?${params}`, {signal}, UserStoreError),
      staleTime: 0,
    })
    users.forEach((user) => this.#queryClient.setQueryData(userKey(user.id), user))
    return users
  }
}
