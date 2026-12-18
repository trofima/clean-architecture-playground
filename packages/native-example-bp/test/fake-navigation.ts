interface FakeEntry {
  url: string
  key: string
  state: unknown
}

interface NavigateOptions {
  state?: unknown
  info?: unknown
  history?: 'auto' | 'push' | 'replace'
}

// An in-memory Navigation API: every navigation dispatches a cancelable `navigate` event
// that listeners may intercept. The test page itself never navigates
export class FakeNavigation extends EventTarget {
  #entries: FakeEntry[]
  #index: number
  #lastKey = 0

  constructor(path: string, {entriesBefore = 0} = {}) {
    super()
    this.#entries = [...Array(entriesBefore).fill('/elsewhere'), path].map((entryPath) => this.#entry(entryPath))
    this.#index = this.#entries.length - 1
  }

  get currentEntry() {
    const {url, key, state} = this.#entries[this.#index]
    return {url, key, index: this.#index, getState: () => state}
  }

  get length() {
    return this.#entries.length
  }

  navigate(url: string, {state, info, history = 'auto'}: NavigateOptions = {}) {
    const destination = this.#entry(url, state)
    const replace = history === 'replace'
    return this.#dispatch(replace ? 'replace' : 'push', destination, info, () => {
      if (replace) this.#entries[this.#index] = destination
      else this.#entries.splice(++this.#index, Infinity, destination)
    })
  }

  back({info}: {info?: unknown} = {}) {
    return this.#traverse(this.#index - 1, info)
  }

  forward({info}: {info?: unknown} = {}) {
    return this.#traverse(this.#index + 1, info)
  }

  traverseTo(key: string, {info}: {info?: unknown} = {}) {
    return this.#traverse(this.#entries.findIndex((entry) => entry.key === key), info)
  }

  // Navigations started by a user gesture can be cancelled; some others (e.g. back without one) can't
  cancelable = true

  #traverse(index: number, info: unknown) {
    return this.#dispatch('traverse', this.#entries[index], info, () => this.#index = index)
  }

  #dispatch(navigationType: string, destination: FakeEntry, info: unknown, commit: () => void) {
    const handlers: (() => unknown)[] = []
    const event = Object.assign(new Event('navigate', {cancelable: this.cancelable}), {
      navigationType,
      info,
      destination: {url: destination.url, key: destination.key, getState: () => destination.state},
      canIntercept: true,
      hashChange: false,
      downloadRequest: null,
      intercept: ({handler}: {handler: () => unknown}) => handlers.push(handler),
    })
    this.dispatchEvent(event)
    if (event.defaultPrevented) {
      const finished = Promise.reject(new DOMException('The navigation was cancelled', 'AbortError'))
      finished.catch(() => {})
      return {finished}
    }
    commit()
    return {finished: Promise.all(handlers.map((handler) => handler())).then(() => undefined)}
  }

  #entry(url: string, state?: unknown): FakeEntry {
    return {url: new URL(url, 'http://localhost').href, key: String(this.#lastKey++), state}
  }

  asNavigation() {
    return this as unknown as Navigation
  }
}
