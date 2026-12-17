/* eslint-disable no-unused-vars */
import {InputError} from '../src/errors/input-error.js'

/**
 * OOP showcase of src/order-list/use-cases/update-order-list.js
 *
 * The classic Clean Architecture cast, one class per role:
 *   Controller -> UseCase (input boundary) -> Entities + Gateways -> Presenter (output boundary) -> ViewModel
 *
 * Where core keeps plain data in an atom and lets the facade expose a view of it,
 * here the entities hide their data and the use case pushes a response model
 * through an output boundary.
 */

/**
 * UseCase (interactor). Implements the Command pattern, so the controller can cancel it.
 */
export class UpdateOrderList {
  constructor({request: {refresh = false} = {}, orderList, orderGateway, userGateway, presenter, notifier, lifetime}) {
    this.#refresh = refresh
    this.#orderList = orderList
    this.#orderGateway = orderGateway
    this.#userGateway = userGateway
    this.#presenter = presenter
    this.#notifier = notifier
    this.#signal = AbortSignal.any([lifetime, this.#abortController.signal])
  }

  get supersedesRunning() {
    return this.#refresh
  }

  cancel() {
    this.#abortController.abort()
  }

  async execute() {
    const hadOrders = this.#orderList.hasOrders
    this.#orderList.startLoading({force: this.#refresh})
    this.#presenter.presentLoadingStarted()

    try {
      const query = this.#refresh ? this.#orderList.refreshQuery : this.#orderList.nextPageQuery
      const page = await this.#orderGateway.listOrders(query, {signal: this.#signal})
      this.#signal.throwIfAborted()
      const users = page.isEmpty ? [] : await this.#userGateway.getUsers(page.uniqueUserIds, {signal: this.#signal})
      this.#signal.throwIfAborted()

      if (this.#refresh) this.#orderList.replaceWith(page, users)
      else this.#orderList.append(page, users)
      this.#presenter.presentOrderList(this.#orderList.toResponse())
    } catch (error) {
      if (this.#signal.aborted) return
      this.#orderList.failLoading()
      this.#presenter.presentLoadingFailed(error, {hadOrders})
      if (hadOrders) this.#notifier.showNotification({type: 'error', message: error.message})
    }
  }

  #refresh
  #orderList
  #orderGateway
  #userGateway
  #presenter
  #notifier
  #signal
  #abortController = new AbortController()
}

/**
 * Entities. They guard their own invariants; nobody touches their data directly.
 */
class OrderList {
  static defaultLimit = 5

  constructor({limit = OrderList.defaultLimit} = {}) {
    if (!Number.isInteger(limit) || limit <= 0)
      throw new InputError('Page size must be a positive integer', {code: 'invalid-page-size'})
    this.#limit = limit
  }

  get hasOrders() {
    return this.#orders.length > 0
  }

  get nextPageQuery() {
    return {offset: this.#offset, limit: this.#limit}
  }

  get refreshQuery() {
    return {offset: 0, limit: Math.max(this.#offset, this.#limit)}
  }

  startLoading({force = false} = {}) {
    if (this.#loading && !force)
      throw new InputError('Order list is already loading', {code: 'order-list-is-loading'})
    this.#loading = true
  }

  failLoading() {
    this.#loading = false
  }

  append(page, users) {
    const orders = page.orders.map((record) => Order.fromRecord(record, users))
    this.#orders = [...this.#orders, ...orders]
    this.#offset += orders.length
    this.#total = page.total
    this.#loading = false
  }

  replaceWith(page, users) {
    this.#orders = page.orders.map((record) => Order.fromRecord(record, users))
    this.#offset = this.#orders.length
    this.#total = page.total
    this.#loading = false
  }

  toResponse() {
    return {
      orders: this.#orders.map((order) => order.toResponse()),
      offset: this.#offset,
      limit: this.#limit,
      total: this.#total,
    }
  }

  #orders = []
  #offset = 0
  #limit
  #total = 0
  #loading = false
}

class Order {
  static fromRecord({id, createdDate, user, sum, paymentStatus, fulfillmentStatus}, users) {
    const userName = users.find(({id: userId}) => userId === user)?.name
    return new Order({id, createdDate, sum, paymentStatus, fulfillmentStatus, userName})
  }

  constructor(data) {
    this.#data = data
  }

  toResponse() {
    return {...this.#data, updating: this.#updating}
  }

  #data
  #updating = false
}

/**
 * Gateways. Adapt the injected stores to the entities' language
 * (core does the same with OrderPage.make / UserRecord.makeList).
 */
class OrderGateway {
  constructor(orderStore) {
    this.#orderStore = orderStore
  }

  async listOrders(query, options) {
    return new OrderPage(await this.#orderStore.listOrders(query, options))
  }

  #orderStore
}

class OrderPage {
  constructor({list, total}) {
    this.#list = list
    this.#total = total
  }

  get orders() {
    return this.#list
  }

  get total() {
    return this.#total
  }

  get isEmpty() {
    return this.#list.length === 0
  }

  get uniqueUserIds() {
    return [...new Set(this.#list.map(({user}) => user))]
  }

  #list
  #total
}

class UserGateway {
  constructor(userStore) {
    this.#userStore = userStore
  }

  getUsers(ids, options) {
    return this.#userStore.getUsers(ids, options)
  }

  #userStore
}

/**
 * Presenter (output boundary implementation). Turns response models into a view model.
 */
class OrderListPresenter {
  constructor(viewModel) {
    this.#viewModel = viewModel
  }

  presentLoadingStarted() {
    this.#viewModel.update((model) => ({...model, loading: true, error: undefined}))
  }

  presentOrderList({orders, offset, limit, total}) {
    this.#viewModel.update((model) => ({
      ...model,
      orders, total,
      page: Math.ceil(offset / limit),
      pageSize: limit,
      hasMore: orders.length < total,
      loading: false,
    }))
  }

  presentLoadingFailed({message, code}, {hadOrders}) {
    this.#viewModel.update((model) => ({
      ...model,
      loading: false,
      error: hadOrders ? undefined : {message, code},
    }))
  }

  #viewModel
}

/**
 * Controller. Translates UI intents into commands and keeps their history,
 * so a refresh can cancel the load it supersedes.
 */
class OrderListController {
  constructor({orderList, orderGateway, userGateway, presenter, notifier, lifetime}) {
    this.#dependencies = {orderList, orderGateway, userGateway, presenter, notifier, lifetime}
  }

  updateOrderList({refresh = false} = {}) {
    const command = new UpdateOrderList({...this.#dependencies, request: {refresh}})
    if (command.supersedesRunning) this.#history.at(-1)?.cancel()
    this.#history.push(command)
    return command.execute()
  }

  #dependencies
  #history = []
}
