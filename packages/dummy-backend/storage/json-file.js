import {readFile, rename, writeFile} from 'node:fs/promises'

// A JSON file read on every access, so edits made by hand show up at once.
// Changes run one after another and replace the file whole, so a crash never leaves it half written.
export class JsonFile {
  #path
  #changes = Promise.resolve()

  constructor(path) {
    this.#path = path
  }

  read = async () => JSON.parse(await readFile(this.#path, 'utf8'))

  change = (fn) => {
    const change = this.#changes.then(async () => {
      const {data, result} = fn(await this.read())
      const temporaryPath = `${this.#path}.${process.pid}.tmp`
      await writeFile(temporaryPath, `${JSON.stringify(data, null, 2)}\n`)
      await rename(temporaryPath, this.#path)
      return result
    })
    this.#changes = change.catch(() => {})
    return change
  }
}
