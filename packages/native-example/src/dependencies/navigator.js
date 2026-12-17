const routePatterns = {
  orderList: new URLPattern({pathname: '/'}),
  order: new URLPattern({pathname: '/order'}),
}

export const matchRoute = (url) => {
  const parsed = new URL(url, 'http://localhost')
  const name = Object.keys(routePatterns).find((key) => routePatterns[key].test(parsed))
  return {
    name: name ?? 'notFound',
    url: `${parsed.pathname}${parsed.search}`,
    query: Object.fromEntries(parsed.searchParams.entries()),
  }
}

// Implements the core Navigator on top of the native Navigation API:
// every same-document navigation (ours, links, back/forward) goes through one `navigate` listener
export class AppNavigator {
  constructor(navigation = globalThis.navigation) {
    this.#navigation = navigation
    this.#route = matchRoute(navigation?.currentEntry?.url ?? '/')
    // Entries before this one belong to previous documents: going back there would leave the app
    this.#firstEntryIndex = navigation?.currentEntry?.index ?? 0

    navigation?.addEventListener('navigate', (event) => {
      if (!event.canIntercept || event.hashChange || event.downloadRequest !== null) return
      const route = matchRoute(event.destination.url)
      // The browser restores scroll (or resets it for new entries) once the handler settles, i.e. after rendering
      event.intercept({handler: () => this.#setRoute(route)})
    })
  }

  get route() {
    return this.#route
  }

  // Subscribers may return a promise that resolves when the route is rendered
  subscribe(subscriber) {
    this.#subscribers.add(subscriber)
    subscriber(this.#route)
    return () => this.#subscribers.delete(subscriber)
  }

  async openOrder(id) {
    await this.#navigation.navigate(`/order?id=${encodeURIComponent(id)}`).finished
  }

  async close() {
    if (this.#navigation.currentEntry.index > this.#firstEntryIndex)
      await this.#navigation.back().finished
    else
      await this.#navigation.navigate('/').finished
  }

  async #setRoute(route) {
    this.#route = route
    await Promise.all([...this.#subscribers].map((subscriber) => subscriber(route)))
  }

  #navigation
  #route
  #firstEntryIndex
  #subscribers = new Set()
}

export const appNavigator = new AppNavigator()
