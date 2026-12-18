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

// Marks navigations core asked for: it has already confirmed leaving (see CloseOrder), so guards let them through
const decided = Symbol('decided')

// Implements the core Navigator on top of the native Navigation API:
// every same-document navigation (ours, links, back/forward) goes through one `navigate` listener
export class AppNavigator {
  constructor(navigation) {
    this.#navigation = navigation
    this.#route = matchRoute(navigation.currentEntry.url)
    // Entries before this one belong to previous documents: going back there would leave the app
    this.#firstEntryIndex = navigation.currentEntry.index

    navigation.addEventListener('navigate', (event) => {
      if (event.hashChange || event.downloadRequest !== null) return
      // The browser doesn't let every navigation be cancelled (e.g. back without a user gesture): those just go
      if (this.#guards.size && event.cancelable && event.info !== decided) {
        event.preventDefault()
        return this.#confirmLeaving(event)
      }
      if (!event.canIntercept) return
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

  // A guard resolves whether the current page may be left; it holds while registered
  guardLeaving(guard) {
    this.#guards.add(guard)
    return () => this.#guards.delete(guard)
  }

  async openOrder(id) {
    await this.#navigation.navigate(`/order/${encodeURIComponent(id)}`, {info: decided}).finished
  }

  async close() {
    if (this.#navigation.currentEntry.index > this.#firstEntryIndex)
      await this.#navigation.back({info: decided}).finished
    else
      await this.#navigation.navigate('/', {info: decided}).finished
  }

  // The navigation is cancelled while guards decide (navigations meanwhile are dropped), then repeated if all agree
  async #confirmLeaving({navigationType, destination}) {
    if (this.#confirming) return
    this.#confirming = true
    try {
      for (const guard of this.#guards)
        if (!await guard()) return
    } finally {
      this.#confirming = false
    }
    const options = {info: decided}
    if (navigationType === 'traverse') this.#navigation.traverseTo(destination.key, options)
    else if (navigationType === 'reload') this.#navigation.reload(options)
    else this.#navigation.navigate(destination.url, {...options, state: destination.getState(), history: navigationType})
  }

  async #setRoute(route) {
    this.#route = route
    await Promise.all([...this.#subscribers].map((subscriber) => subscriber(route)))
  }

  #navigation
  #route
  #firstEntryIndex
  #subscribers = new Set()
  #guards = new Set()
  #confirming = false
}
