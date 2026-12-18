import {LitElement, css} from 'lit'
import {customElement} from 'lit/decorators.js'

// Fires `visible` once it comes within 50px of the viewport. Re-create it to be told again
@customElement('visible-trigger')
export class VisibleTrigger extends LitElement {
  static override styles = css`
    :host {
      display: block;
      height: 1px;
    }
  `

  #observer?: IntersectionObserver

  override connectedCallback() {
    super.connectedCallback()
    this.#observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      this.#observer?.disconnect()
      this.dispatchEvent(new Event('visible'))
      // The document's own viewport: the margin applies inside iframes too, unlike with the implicit root
    }, {root: document, rootMargin: '50px'})
    this.#observer.observe(this)
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.#observer?.disconnect()
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'visible-trigger': VisibleTrigger
  }
}
