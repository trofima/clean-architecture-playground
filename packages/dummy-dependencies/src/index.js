import {OrderStoreError, UserStoreError} from '@clean-architecture-playground/core'

// Dummy dependencies shared by the framework examples, here just for convenience.
// They implement core's dependency contracts (OrderStore, UserStore, Notifier) in memory.

const users = [
  {id: '1', name: 'Punjk Srenjk', billingAddress: 'Ukraine, Sevastopol, Kvitucha St, 48'},
  {id: '2', name: 'Chmykh Zhvykh', billingAddress: 'Ukraine, Donetsk, Lisnyi blvd, 1'},
  {id: '3', name: 'Chvjak Pjak', billingAddress: 'Ukraine, Luhansk, Naberezhna Ave, 15'},
  {id: '4', name: 'Bzdjukh Shmyrk', billingAddress: 'Ukraine, Simferopol, Vyshneva St, 7'},
  {id: '5', name: 'Hlypa Zhmykh', billingAddress: 'Ukraine, Melitopol, Sonyachna St, 23'},
  {id: '6', name: 'Krjak Pupyrchyk', billingAddress: 'Ukraine, Mariupol, Morska Ave, 102'},
  {id: '7', name: 'Shpundjyk Bulkin', billingAddress: 'Ukraine, Kherson, Dniprovska St, 5'},
  {id: '8', name: 'Zhuzha Tryndets', billingAddress: 'Ukraine, Horlivka, Kashtanova St, 31'},
  {id: '9', name: 'Pshyk Mymrenko', billingAddress: 'Ukraine, Yalta, Prymorska St, 12'},
  {id: '10', name: 'Hrjuk Kvachenko', billingAddress: 'Ukraine, Berdiansk, Kurortna St, 66'},
]

const day = 24 * 60 * 60 * 1000

const generateOrder = (index) => {
  const user = users[index % users.length]
  const createdDate = new Date(Date.UTC(2023, 0, 1) + index * 7 * day + (index * 37 % 24) * 60 * 60 * 1000)
  return {
    id: String(index + 1),
    createdDate: createdDate.toISOString(),
    updatedDate: new Date(createdDate.getTime() + (index % 9 + 1) * day).toISOString(),
    user: user.id,
    sum: Number(((index + 1) * 7919 % 100000 / 100).toFixed(2)),
    paymentStatus: index % 3 === 0 ? 'unpaid' : 'paid',
    fulfillmentStatus: index % 4 === 0 ? 'pending' : 'fulfilled',
    shippingAddress: user.billingAddress,
  }
}

export const dummyData = {
  orders: Array.from({length: 103}, (_, index) => generateOrder(index)),
  users,
}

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
