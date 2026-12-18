import {ApiError} from './api-error.js'
import {mockOrders, mockUsers} from './mock-data.js'
import type {OrderRecord, PageQuery, RequestOptions, ShopBackend, User} from './types.js'

const wait = (ms: number, signal?: AbortSignal) => new Promise<void>((resolve, reject) => {
  signal?.throwIfAborted()
  const timer = setTimeout(resolve, ms)
  signal?.addEventListener('abort', () => {
    clearTimeout(timer)
    reject(signal.reason)
  }, {once: true})
})

// An in-memory server with network-like latency, so the app's loading states can be seen
export class MockBackend implements ShopBackend {
  readonly #orders: Map<string, OrderRecord>
  readonly #users: Map<string, User>
  readonly #latency: number

  constructor({orders = mockOrders, users = mockUsers, latency = 600} = {}) {
    this.#orders = new Map(orders.map((order) => [order.id, structuredClone(order)]))
    this.#users = new Map(users.map((user) => [user.id, structuredClone(user)]))
    this.#latency = latency
  }

  async listOrders({offset, limit}: PageQuery, {signal}: RequestOptions = {}) {
    await this.#respond(signal)
    const all = [...this.#orders.values()]
    return structuredClone({list: all.slice(offset, offset + limit), total: all.length})
  }

  async getOrder(id: string, {signal}: RequestOptions = {}) {
    await this.#respond(signal)
    const order = this.#orders.get(id)
    if (!order) throw new ApiError(`Order "${id}" is not found`, 'not-found')
    return structuredClone(order)
  }

  async saveOrder(order: OrderRecord) {
    await this.#respond()
    if (!this.#orders.has(order.id)) throw new ApiError(`Order "${order.id}" is not found`, 'not-found')
    this.#orders.set(order.id, {...structuredClone(order), updatedDate: new Date().toISOString()})
  }

  async removeOrder(id: string) {
    await this.#respond()
    if (!this.#orders.delete(id)) throw new ApiError(`Order "${id}" is not found`, 'not-found')
  }

  async getUser(id: string, {signal}: RequestOptions = {}) {
    await this.#respond(signal)
    const user = this.#users.get(id)
    if (!user) throw new ApiError(`User "${id}" is not found`, 'not-found')
    return structuredClone(user)
  }

  async getUsers(ids: string[], {signal}: RequestOptions = {}) {
    await this.#respond(signal)
    return structuredClone(ids.flatMap((id) => this.#users.get(id) ?? []))
  }

  #respond(signal?: AbortSignal) {
    return wait(this.#latency * (0.5 + Math.random()), signal)
  }
}
