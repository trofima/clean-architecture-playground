import {LitElement, css, html} from 'lit'
import {keyed} from 'lit/directives/keyed.js'
import './order-list/index.js'
import './order/index.js'
import {appNavigator} from './dependencies/navigator.js'

export class App extends LitElement {
  static properties = {
    orderManagement: {attribute: false},
    route: {state: true},
  }

  static styles = css`
    :host {
      display: block;
    }
  `

  connectedCallback() {
    super.connectedCallback()
    // Navigation resolves once the route is rendered, so the browser restores scroll against the final layout
    this.#unsubscribe = appNavigator.subscribe((route) => {
      this.route = route
      return this.updateComplete
    })
  }

  disconnectedCallback() {
    super.disconnectedCallback()
    this.#unsubscribe?.()
    this.#unsubscribe = undefined
  }

  updated() {
    document.title = this.#isOrderOpen
      ? `Order #${this.route.query.id ?? ''} — Native Example`
      : 'Order List — Native Example'
  }

  render() {
    const orderId = this.route.query.id ?? ''

    // The list stays mounted while an order is open, so it keeps its state and receives order updates
    return html`
      <div ?hidden=${this.#isOrderOpen}>
        <app-order-list .orderManagement=${this.orderManagement}></app-order-list>
      </div>
      ${this.#isOrderOpen ? keyed(orderId, html`
        <app-order .orderManagement=${this.orderManagement} .orderId=${orderId}></app-order>
      `) : ''}
    `
  }

  get #isOrderOpen() {
    return this.route.name === 'order'
  }

  #unsubscribe
}

customElements.define('app-root', App)

export default App
