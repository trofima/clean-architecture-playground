import {JsonFile} from './json-file.js'

export class JsonUserStore {
  #file

  constructor(path) {
    this.#file = new JsonFile(path)
  }

  findUser = async (id) => (await this.#file.read()).find((user) => user.id === id)

  findUsers = async (ids) => (await this.#file.read()).filter((user) => ids.includes(user.id))
}
