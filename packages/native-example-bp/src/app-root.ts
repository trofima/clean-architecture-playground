import {LitElement, html, nothing} from 'lit'
import {customElement, property, state} from 'lit/decorators.js'
import {keyed} from 'lit/directives/keyed.js'
import {provide} from '@lit/context'
import {servicesContext, type Services} from './context.js'
import {titleOf, type Route, type Router} from './services/router.js'
import {pageHostStyles} from './shared/styles.js'
import './order-list/order-list-page.js'
import './order/order-page.js'

export type AppServices = Omit<Services, 'navigation'> & {router: Router}

// Provides the services to the pages and shows the page of the current route
@customElement('app-root')
export class AppRoot extends LitElement {
  static override styles = pageHostStyles

  @property({attribute: false}) services!: AppServices

  @provide({context: servicesContext}) protected provided!: Services

  @state() private route!: Route
  #stopListening?: () => void

  override connectedCallback() {
    const {router, ...rest} = this.services
    this.provided = {...rest, navigation: router}
    this.route = router.route
    // The navigation settles once the route is rendered, so the browser restores scroll against the final layout
    this.#stopListening = router.listen((route) => {
      this.route = route
      return this.updateComplete
    })
    super.connectedCallback()
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.#stopListening?.()
  }

  protected override updated(changed: Map<string, unknown>) {
    if (changed.has('route')) document.title = `${titleOf(this.route)} — Native Example BP`
  }

  // The list stays mounted while an order is open: it keeps its state and shows the order's saved changes
  override render() {
    const orderId = this.route.name === 'order' ? this.route.params.id : undefined
    return html`
      <order-list-page ?hidden=${orderId !== undefined}></order-list-page>
      ${orderId === undefined ? nothing : keyed(orderId, html`<order-page .orderId=${orderId}></order-page>`)}
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'app-root': AppRoot
  }
}
