import {JsonFile} from './json-file.js'

export class JsonOrderStore {
  #file

  constructor(path) {
    this.#file = new JsonFile(path)
  }

  listOrders = async ({offset, limit}) => {
    const orders = await this.#file.read()
    return {list: orders.slice(offset, offset + limit), total: orders.length}
  }

  findOrder = async (id) => (await this.#file.read()).find((order) => order.id === id)

  saveOrder = (order) => this.#file.change((orders) => ({
    data: orders.map((stored) => stored.id === order.id ? order : stored),
  }))

  removeOrder = (id) => this.#file.change((orders) => {
    const data = orders.filter((order) => order.id !== id)
    return {data, result: data.length < orders.length}
  })
}
