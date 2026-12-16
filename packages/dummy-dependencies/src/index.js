import {OrderStoreError, UserStoreError} from '@clean-architecture-playground/core'
import {dummyData} from './dummy-data.js'

// Dummy dependencies shared by the framework examples, here just for convenience.
// They implement core's dependency contracts (OrderStore, UserStore, Notifier) in memory.

export {dummyData}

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
    const savedOrder = {...order, updatedDate: new Date().toISOString()}
    this.#orders = this.#orders.map((item) => item.id === savedOrder.id ? savedOrder : item)
  }

  async removeOrder(id) {
    await delay(1000)
    this.#orders = this.#orders.filter((item) => item.id !== id)
  }

  #orders = dummyData.orders.map((order) => ({...order}))
}

export class InMemoryUserStore {
  async getUser(id, {signal} = {}) {
    await delay(100, signal)
    const user = this.#users.find((item) => item.id === id)
    if (!user) throw new UserStoreError(`User "${id}" not found`, {code: 'not-found'})
    return {...user}
  }

  async getUsers(ids, {signal} = {}) {
    await delay(100, signal)
    return this.#users.filter(({id}) => ids.includes(id)).map((user) => ({...user}))
  }

  #users = dummyData.users.map((user) => ({...user}))
}

export class Notifier {
  async showNotification({type, message}) {
    window.alert(`${type}: ${message}`)
  }

  async confirm(message, {type: _}) {
    return window.confirm(message)
  }
}

export const orderStore = new InMemoryOrderStore()
export const userStore = new InMemoryUserStore()
export const notifier = new Notifier()
