import {OrderStoreError} from 'core'
import {dummyData} from './data.js'

const delay = (ms, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) return reject(signal.reason)
  const timer = setTimeout(resolve, ms)
  signal?.addEventListener('abort', () => {
    clearTimeout(timer)
    reject(signal.reason)
  }, {once: true})
})

export class InMemoryOrderStore {
  async getOrder(id, {signal} = {}) {
    await delay(1000, signal)
    const order = this.#orders.find((item) => item.id === id)
    if (!order) throw new OrderStoreError(`Order "${id}" not found`, {code: 'not-found'})
    return {...order}
  }

  async listOrders({offset, limit}, {signal} = {}) {
    await delay(1000, signal)
    return {
      total: this.#orders.length,
      list: this.#orders.slice(offset, offset + limit).map((order) => ({...order})),
    }
  }

  async saveOrder(order) {
    await delay(1000)
    const updatedOrder = {...order, updatedDate: new Date().toISOString()}
    this.#orders = this.#orders.map((item) => item.id === updatedOrder.id ? updatedOrder : item)
  }

  async removeOrder(id) {
    await delay(1000)
    this.#orders = this.#orders.filter((item) => item.id !== id)
  }

  #orders = dummyData.orders.map((order) => ({...order}))
}

export const orderStore = new InMemoryOrderStore()
