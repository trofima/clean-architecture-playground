import {LitElement, html, nothing} from 'lit'
import {keyed} from 'lit/directives/keyed.js'
import './order-list/index.js'
import './order/index.js'
import {pageHostStyles} from './common/page.js'
import {routes} from './routes.js'

export class App extends LitElement {
  static properties = {
    orderManagement: {attribute: false},
    navigator: {attribute: false},
    route: {state: true},
  }

  static styles = pageHostStyles

  connectedCallback() {
    super.connectedCallback()
    // Navigation resolves once the route is rendered, so the browser restores scroll against the final layout
    this.#unsubscribe = this.navigator.subscribe((route) => {
      this.route = route
      return this.updateComplete
    })
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.#unsubscribe?.()
    this.#unsubscribe = undefined
  }

  updated(changed) {
    if (!changed.has('route')) return
    const {name, params} = this.route
    document.title = `${routes[name].title(params)} — Native Example`
  }

  render() {
    const orderId = this.route.params.id

    // The list stays mounted while an order is open, so it keeps its state and receives order updates
    return html`
      <app-order-list ?hidden=${this.#isOrderOpen} .orderManagement=${this.orderManagement}></app-order-list>
      ${this.#isOrderOpen ? keyed(orderId, html`
        <app-order .orderManagement=${this.orderManagement} .navigator=${this.navigator} .orderId=${orderId}></app-order>
      `) : nothing}
    `
  }

  get #isOrderOpen() {
    return this.route.name === 'order'
  }

  #unsubscribe
}

customElements.define('app-root', App)

export default App
