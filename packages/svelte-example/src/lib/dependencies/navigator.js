// The app's routes, by their ids (see src/routes), and their URLs
const orderListRoute = '/'
const orderListUrl = '/'
const orderRoute = '/orders/[id]'
const orderUrl = (id) => `/orders/${encodeURIComponent(id)}`

// Implements the core Navigator over SvelteKit's router: `goto`, `preloadCode` and `page` from $app, and the browser's window.
// The app gives its `beforeNavigate` to SvelteKit's, so every client-side navigation (ours, links, back/forward) passes it.
// A navigation that fails to load its page would end on SvelteKit's error page. So navigations of core load the page's
// code first, and when that fails they don't start: they reject with why, and core tells the user.
export class KitNavigator {
  constructor({goto, preloadCode, page, window}) {
    this.#goto = goto
    this.#preloadPageSourceCode = preloadCode
    this.#page = page
    this.#window = window
  }

  // The entry remembers it was opened from within the app, across reloads too, so closing can go back to it
  async openOrder(id) {
    await this.#preloadPageSourceCode(orderRoute)
    await this.#navigate(orderUrl(id), {state: {openedInApp: true}, persistState: true})
  }

  // An order opened directly (a link, a bookmark) is replaced by the list: going back would leave the app
  async close() {
    await this.#preloadPageSourceCode(orderListRoute)
    if (this.#page.state.openedInApp) await this.#traverse(-1)
    else await this.#navigate(orderListUrl, {replace: true})
  }

  // The page shown may guard leaving it: the guard resolves whether it may be left
  guardLeaving(guard) {
    this.#guard = guard
    return () => {
      if (this.#guard === guard) this.#guard = undefined
    }
  }

  // Core has already confirmed leaving on the navigations it asks for (see makeCloseOrder), so they go: its traversals
  // are let through, and only this navigator calls goto, so the app must not call it elsewhere.
  // Others are cancelled while the guard decides (navigations meanwhile are dropped), then repeated if it agrees.
  // Leaving the app (a reload, closing the tab, another site) is not guarded: core cannot ask the user then.
  beforeNavigate = (navigation) => {
    const letThrough = this.#letThrough
    this.#letThrough = undefined
    if (letThrough) return letThrough(navigation.complete)
    if (!this.#guard || navigation.type === 'goto' || navigation.willUnload) return
    navigation.cancel()
    this.#confirmLeaving(navigation)
  }

  // goto resolves once SvelteKit has rendered the page navigated to, or its error page when loading the page fails
  #navigate(url, options) {
    return this.#goto(url, options)
  }

  // The browser traverses history without telling when it is done: SvelteKit's navigation does
  #traverse(delta) {
    return new Promise((resolve) => {
      this.#letThrough = resolve
      this.#window.history.go(delta)
    })
  }

  // SvelteKit undoes a cancelled back/forward navigation by traversing back. The browser drops traversals
  // started before that is done, which it tells by a popstate event (that SvelteKit ignores)
  #traversedBack() {
    return new Promise((resolve) => this.#window.addEventListener('popstate', resolve, {once: true}))
  }

  async #confirmLeaving({type, delta, to}) {
    if (this.#confirming) return
    this.#confirming = true
    // Before the first await, so still synchronous with the cancel: SvelteKit's undo cannot be missed
    const undone = type === 'popstate' ? this.#traversedBack() : undefined
    const confirmed = await this.#guard().finally(() => this.#confirming = false)
    if (!confirmed) return
    await undone
    const repeated = type === 'popstate' ? this.#traverse(delta) : this.#navigate(to.url)
    // SvelteKit shows a failing navigation itself, on its error page: only one aborted by another navigation rejects
    repeated.catch(() => {})
  }

  #goto
  #preloadPageSourceCode
  #page
  #window
  #guard
  #letThrough
  #confirming = false
}
