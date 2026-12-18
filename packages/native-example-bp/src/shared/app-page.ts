import {LitElement, css, html} from 'lit'
import {customElement, property} from 'lit/decorators.js'
import logo from '../assets/web-components-logo.svg'

// The branded page frame: a header with the page's subtitle and actions, and the page content
@customElement('app-page')
export class AppPage extends LitElement {
  static override styles = css`
    :host {
      display: block;
      max-width: 800px;
      margin: 0 auto;
      padding: var(--wa-space-2xl) var(--wa-space-l) var(--wa-space-3xl);
    }

    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--wa-space-m);
      margin-bottom: var(--wa-space-xl);
    }

    .brand {
      display: flex;
      align-items: center;
      gap: var(--wa-space-s);
    }

    img {
      width: 46px;
      height: 38px;
      flex-shrink: 0;
    }

    h1 {
      margin: 0;
      font-size: var(--wa-font-size-xl);
      line-height: 1.15;
    }

    p {
      margin: var(--wa-space-3xs) 0 0;
      font-size: var(--wa-font-size-s);
      color: var(--wa-color-text-quiet);
    }

    .actions {
      display: flex;
      gap: var(--wa-space-xs);
    }
  `

  @property() subtitle = ''

  override render() {
    return html`
      <main>
        <header>
          <div class="brand">
            <img src=${logo} alt="Web Components logo" />
            <div>
              <h1>Native Example BP</h1>
              <p>${this.subtitle}</p>
            </div>
          </div>
          <div class="actions"><slot name="actions"></slot></div>
        </header>
        <slot></slot>
      </main>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'app-page': AppPage
  }
}
