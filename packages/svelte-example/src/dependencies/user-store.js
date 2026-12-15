import {UserStoreError} from 'core'
import {dummyData} from './data.js'

const delay = (ms, signal) => new Promise((resolve, reject) => {
  if (signal?.aborted) return reject(signal.reason)
  const timer = setTimeout(resolve, ms)
  signal?.addEventListener('abort', () => {
    clearTimeout(timer)
    reject(signal.reason)
  }, {once: true})
})

export class InMemoryUserStore {
  async getUser(id, {signal} = {}) {
    await delay(100, signal)
    const user = this.#users.find((item) => item.id === id)
    if (!user) throw new UserStoreError(`User "${id}" not found`, {code: 'not-found'})
    return {...user}
  }

  async getUsers(ids, {signal} = {}) {
    await delay(100, signal)
    const filtered = ids ? this.#users.filter(({id}) => ids.includes(id)) : this.#users
    return filtered.map((user) => ({...user}))
  }

  #users = dummyData.users.map((user) => ({...user}))
}

export const userStore = new InMemoryUserStore()
