import {parseOrderPage, parseOrderRecord, parseUser, parseUsers} from './schemas.js'
import type {OrderPage, OrderRecord, PageQuery, RequestOptions, ShopBackend, User} from './types.js'

// The app's typed access to the server: every answer is validated before the app sees it
export class ShopApi {
  readonly #backend: ShopBackend

  constructor(backend: ShopBackend) {
    this.#backend = backend
  }

  async listOrders(query: PageQuery, options?: RequestOptions): Promise<OrderPage> {
    return parseOrderPage(await this.#backend.listOrders(query, options))
  }

  async getOrder(id: string, options?: RequestOptions): Promise<OrderRecord> {
    return parseOrderRecord(await this.#backend.getOrder(id, options))
  }

  // Answers with the order as saved: the server sets its updated date
  async saveOrder(order: OrderRecord): Promise<OrderRecord> {
    return parseOrderRecord(await this.#backend.saveOrder(order))
  }

  async removeOrder(id: string): Promise<void> {
    await this.#backend.removeOrder(id)
  }

  async getUser(id: string, options?: RequestOptions): Promise<User> {
    return parseUser(await this.#backend.getUser(id, options))
  }

  async getUsers(ids: string[], options?: RequestOptions): Promise<User[]> {
    return parseUsers(await this.#backend.getUsers(ids, options))
  }
}
