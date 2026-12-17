import {writable} from 'svelte/store'

const parseRoute = (url) => {
  const parsed = new URL(url, 'http://localhost')
  return {
    url: `${parsed.pathname}${parsed.search}`,
    pathname: parsed.pathname,
    query: Object.fromEntries(parsed.searchParams.entries()),
  }
}

const currentLocationUrl = () =>
  typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '/'

export class AppNavigator {
  constructor() {
    const initialUrl = currentLocationUrl()
    this.#history = [initialUrl]
    this.#route = writable(parseRoute(initialUrl))

    if (typeof window !== 'undefined') {
      // The app restores scroll itself; the browser's restoration would fight it on back navigation
      window.history.scrollRestoration = 'manual'
      window.addEventListener('popstate', () => {
        this.#route.set(parseRoute(currentLocationUrl()))
      })
    }
  }

  subscribe(subscriber) {
    return this.#route.subscribe(subscriber)
  }

  async openOrder(id) {
    await this.#open(`/order?id=${encodeURIComponent(id)}`)
  }

  async #open(url) {
    if (typeof window !== 'undefined')
      window.history.pushState({}, '', url)
    this.#history.push(url)
    this.#route.set(parseRoute(url))
  }

  async close() {
    if (this.#history.length > 1) {
      this.#history.pop()
      const previousUrl = this.#history.at(-1)
      if (typeof window !== 'undefined')
        window.history.back()
      this.#route.set(parseRoute(previousUrl))
    } else await this.#open('/')
  }

  #history
  #route
}

export const appNavigator = new AppNavigator()
