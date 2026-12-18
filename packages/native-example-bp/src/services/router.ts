export type Route =
  | {name: 'orderList', params: Record<string, never>}
  | {name: 'order', params: {id: string}}

export const homeUrl = '/'

const routePatterns = {
  orderList: new URLPattern({pathname: '/'}),
  order: new URLPattern({pathname: '/order/:id'}),
}

export const routeTitles: {[Name in Route['name']]: (route: Extract<Route, {name: Name}>) => string} = {
  orderList: () => 'Order List',
  order: ({params}) => `Order #${params.id}`,
}

export const titleOf = (route: Route) => route.name === 'order' ? routeTitles.order(route) : routeTitles.orderList(route)

// Takes an absolute URL; undefined when no route matches
export const matchRoute = (url: string): Route | undefined => {
  if (routePatterns.orderList.test(url)) return {name: 'orderList', params: {}}
  const order = routePatterns.order.exec(url)
  // URLPattern keeps groups percent-encoded
  if (order) return {name: 'order', params: {id: decodeURIComponent(order.pathname.groups.id ?? '')}}
}

// What pages need to move around the app
export interface OrderNavigation {
  openOrder(id: string): Promise<void>
  close(): Promise<void>
  guardLeave(guard: LeaveGuard): () => void
}

export type RouteListener = (route: Route) => unknown
export type LeaveGuard = () => Promise<boolean>

// Marks navigations the app has already decided on, so leave guards let them through
const approved = Symbol('approved')

// A cancelled navigation finishes settling a task later: repeating it earlier fails
const nextTask = () => new Promise((resolve) => setTimeout(resolve))

interface EntryState {
  openedInApp?: boolean
}

// Routes every same-document navigation (the app's own, links, back/forward) through the Navigation API
export class Router implements OrderNavigation {
  readonly #navigation: Navigation
  readonly #listeners = new Set<RouteListener>()
  #route: Route
  #guard?: LeaveGuard
  #askingGuard = false

  constructor(navigation: Navigation) {
    this.#navigation = navigation
    const url = navigation.currentEntry?.url ?? location.href
    const route = matchRoute(url)
    this.#route = route ?? {name: 'orderList', params: {}}
    navigation.addEventListener('navigate', this.#handleNavigate)
    // A page load fires no navigate event: an unknown URL is replaced here
    if (!route) this.#goHome()
  }

  get route(): Route {
    return this.#route
  }

  // Listeners may return a promise that settles once the route is rendered: the browser restores scroll after it
  listen(listener: RouteListener): () => void {
    this.#listeners.add(listener)
    return () => this.#listeners.delete(listener)
  }

  // The shown page may refuse to be left; only one guard is active at a time
  guardLeave(guard: LeaveGuard): () => void {
    this.#guard = guard
    return () => {
      if (this.#guard === guard) this.#guard = undefined
    }
  }

  async openOrder(id: string) {
    const state: EntryState = {openedInApp: true}
    await this.#navigation.navigate(`/order/${encodeURIComponent(id)}`, {state, info: approved}).finished
  }

  // Back to where the order was opened from; an order opened directly is replaced by the list, so the app isn't left
  async close() {
    const state = this.#navigation.currentEntry?.getState() as EntryState | undefined
    if (state?.openedInApp) await this.#navigation.back({info: approved}).finished
    else await this.#navigation.navigate(homeUrl, {history: 'replace', info: approved}).finished
  }

  #handleNavigate = (event: NavigateEvent) => {
    if (event.hashChange || event.downloadRequest !== null) return
    // Some navigations can't be cancelled (e.g. back without a user gesture): those just go
    if (this.#guard && event.cancelable && event.info !== approved) {
      event.preventDefault()
      void this.#askToLeave(event)
      return
    }
    if (!event.canIntercept) return
    const route = matchRoute(event.destination.url)
    event.intercept({handler: route ? () => this.#show(route) : () => this.#goHome()})
  }

  // Navigations while the guard decides are dropped; an agreed one is repeated
  async #askToLeave({navigationType, destination}: NavigateEvent) {
    if (this.#askingGuard || !this.#guard) return
    this.#askingGuard = true
    let agreed: boolean
    try {
      agreed = await this.#guard()
    } finally {
      this.#askingGuard = false
    }
    if (!agreed) return
    await nextTask()
    if (navigationType === 'traverse') {
      this.#navigation.traverseTo(destination.key, {info: approved})
      return
    }
    this.#navigation.navigate(destination.url, {
      info: approved,
      state: destination.getState(),
      history: navigationType === 'push' ? 'push' : 'replace',
    })
  }

  async #show(route: Route) {
    this.#route = route
    await Promise.all([...this.#listeners].map((listener) => listener(route)))
  }

  // Not awaited: the new navigation supersedes the one it starts from
  #goHome() {
    this.#navigation.navigate(homeUrl, {history: 'replace', info: approved})
  }
}
