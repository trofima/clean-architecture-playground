import {fallbackUrl, routes} from '../routes.js'

// Takes an absolute URL, as the Navigation API reports it; undefined when no route matches
export const matchRoute = (url) => {
  for (const [name, {pattern}] of Object.entries(routes)) {
    const match = pattern.exec(url)
    if (match) return {name, params: decodeParams(match.pathname.groups)}
  }
}

// URLPattern keeps groups percent-encoded, as they are in the URL
const decodeParams = (groups) =>
  Object.fromEntries(Object.entries(groups).map(([key, value]) => [key, decodeURIComponent(value)]))

// A cancelled navigation is settled in a later task, and repeating it before fails (a traversal: "Invalid key").
// No event marks it: `navigateerror` comes too early, and only the navigation's starter gets its `finished` promise
const cancellationSettled = () => new Promise((resolve) => setTimeout(resolve))

// Marks navigations core asked for: it has already confirmed leaving (see makeCloseOrder), so guards let them through
const decided = Symbol('decided')

// Implements the core Navigator on top of the native Navigation API:
// every same-document navigation (ours, links, back/forward) goes through one `navigate` listener
export class AppNavigator {
  constructor(navigation) {
    this.#navigation = navigation
    const {url} = navigation.currentEntry
    this.#route = matchRoute(url) ?? matchRoute(new URL(fallbackUrl, url).href)

    navigation.addEventListener('navigate', (event) => {
      if (event.hashChange || event.downloadRequest !== null) return
      // The browser doesn't let every navigation be cancelled (e.g. back without a user gesture): those just go
      if (this.#guard && event.cancelable && event.info !== decided) {
        event.preventDefault()
        return this.#confirmLeaving(event)
      }
      if (!event.canIntercept) return
      const route = matchRoute(event.destination.url)
      // The browser restores scroll (or resets it for new entries) once the handler settles, i.e. after rendering
      event.intercept({handler: () => route ? this.#setRoute(route) : this.#redirect()})
    })
    // A page load fires no `navigate` event: an unknown URL is redirected here (its fallback route is already set)
    if (!matchRoute(url)) this.#redirect()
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

  // The page shown may guard leaving it: the guard resolves whether it may be left
  guardLeaving(guard) {
    this.#guard = guard
    return () => {
      if (this.#guard === guard) this.#guard = undefined
    }
  }

  // The entry remembers it was opened from within the app, across reloads too, so closing can go back to it
  async openOrder(id) {
    await this.#navigation.navigate(`/order/${encodeURIComponent(id)}`, {state: {openedInApp: true}, info: decided}).finished
  }

  // An order opened directly (a link, a bookmark) is replaced by the list: going back would leave the app
  async close() {
    if (this.#navigation.currentEntry.getState()?.openedInApp)
      await this.#navigation.back({info: decided}).finished
    else
      await this.#navigation.navigate('/', {history: 'replace', info: decided}).finished
  }

  // The navigation is cancelled while the guard decides (navigations meanwhile are dropped), then repeated if it agrees
  async #confirmLeaving({navigationType, destination}) {
    if (this.#confirming) return
    this.#confirming = true
    const confirmed = await this.#guard().finally(() => this.#confirming = false)
    if (!confirmed) return
    await cancellationSettled()
    if (navigationType === 'traverse') this.#navigation.traverseTo(destination.key, {info: decided})
    else this.#navigation.navigate(destination.url, {info: decided, history: navigationType === 'push' ? 'push' : 'replace'})
  }

  // Not awaited: the new navigation supersedes the one it is started from
  #redirect() {
    this.#navigation.navigate(fallbackUrl, {history: 'replace', info: decided})
  }

  async #setRoute(route) {
    this.#route = route
    await Promise.all([...this.#subscribers].map((subscriber) => subscriber(route)))
  }

  #navigation
  #route
  #subscribers = new Set()
  #guard
  #confirming = false
}
