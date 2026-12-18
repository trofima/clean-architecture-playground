import {AsyncFunctionSpy} from '@borshch/utilities'
import {makeHttpApp} from './app.js'

// A backend whose use cases each present their usual outcome, through the presenter of the request
export class BackendMock {
  static order = {id: '1'}
  static user = {id: '1'}

  #presenter

  listOrders = this.#presenting('presentOrderPage', {list: [BackendMock.order], total: 1})
  getOrder = this.#presenting('presentOrder', BackendMock.order)
  saveOrder = this.#presenting('presentSavedOrder', BackendMock.order)
  removeOrder = this.#presenting('presentOrderRemoved', BackendMock.order.id)
  getUser = this.#presenting('presentUser', BackendMock.user)
  getUsers = this.#presenting('presentUsers', [BackendMock.user])

  presentingThrough = (presenter) => {
    this.#presenter = presenter
    return this
  }

  #presenting(outcome, data) {
    return new AsyncFunctionSpy(async () => this.#presenter[outcome](data))
  }
}

// Requests go through the real Hono app in memory, the backend mocked: no server, no port
export const setupHttpApp = ({latency = 0} = {}) => {
  const backend = new BackendMock()
  const app = makeHttpApp({makeBackend: backend.presentingThrough, latency})
  const request = (path, {method = 'GET', body, headers} = {}) => app.request(path, {
    method,
    body: typeof body === 'string' || body === undefined ? body : JSON.stringify(body),
    headers: {'Content-Type': 'application/json', ...headers},
  })
  return {backend, request}
}
