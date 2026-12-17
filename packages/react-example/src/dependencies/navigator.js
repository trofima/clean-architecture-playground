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
    this.#route = parseRoute(initialUrl)

    if (typeof window !== 'undefined') {
      // The app restores scroll itself; the browser's restoration would fight it on back navigation
      window.history.scrollRestoration = 'manual'
      window.addEventListener('popstate', () => {
        this.#setRoute(parseRoute(currentLocationUrl()))
      })
    }
  }

  subscribe = (subscriber) => {
    this.#subscribers.add(subscriber)
    return () => this.#subscribers.delete(subscriber)
  }

  getSnapshot = () => this.#route

  async openOrder(id) {
    await this.#open(`/order?id=${encodeURIComponent(id)}`)
  }

  async #open(url) {
    if (typeof window !== 'undefined')
      window.history.pushState({}, '', url)
    this.#history.push(url)
    this.#setRoute(parseRoute(url))
  }

  async close() {
    if (this.#history.length > 1) {
      this.#history.pop()
      const previousUrl = this.#history.at(-1)
      if (typeof window !== 'undefined')
        window.history.back()
      this.#setRoute(parseRoute(previousUrl))
    } else await this.#open('/')
  }

  #setRoute(nextRoute) {
    this.#route = nextRoute
    this.#subscribers.forEach((subscriber) => subscriber(nextRoute))
  }

  #history
  #route
  #subscribers = new Set()
}

export const appNavigator = new AppNavigator()
