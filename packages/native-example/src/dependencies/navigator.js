import {fallbackRoute, routes} from '../routes.js'

// Takes an absolute URL, as the Navigation API reports it
export const matchRoute = (url) => {
  for (const [name, {pattern}] of Object.entries(routes)) {
    const match = pattern.exec(url)
    if (match) return {name, params: decodeParams(match.pathname.groups)}
  }
  return {name: fallbackRoute, params: {}}
}

// URLPattern keeps groups percent-encoded, as they are in the URL
const decodeParams = (groups) =>
  Object.fromEntries(Object.entries(groups).map(([key, value]) => [key, decodeURIComponent(value)]))

// Implements the core Navigator on top of the native Navigation API:
// every same-document navigation (ours, links, back/forward) goes through one `navigate` listener
export class AppNavigator {
  constructor(navigation) {
    this.#navigation = navigation
    this.#route = matchRoute(navigation.currentEntry.url)
    // Entries before this one belong to previous documents: going back there would leave the app
    this.#firstEntryIndex = navigation.currentEntry.index

    navigation.addEventListener('navigate', (event) => {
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
    await this.#navigation.navigate(`/order/${encodeURIComponent(id)}`).finished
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
