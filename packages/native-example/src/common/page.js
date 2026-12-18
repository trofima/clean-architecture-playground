import {css, html} from 'lit'
import webComponentsLogo from '../assets/web-components-logo.svg'

// Block hosts that still honor `hidden`, which a plain `display: block` would override
export const pageHostStyles = css`
  :host {
    display: block;
  }

  :host([hidden]) {
    display: none;
  }
`

export const pageStyles = css`
  .page {
    max-width: 800px;
    margin: 0 auto;
    padding: var(--wa-space-2xl) var(--wa-space-l) var(--wa-space-3xl);
  }

  .brand-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: var(--wa-space-m);
    margin-bottom: var(--wa-space-xl);
  }

  .brand-title {
    display: flex;
    align-items: center;
    gap: var(--wa-space-s);
  }

  .brand-logo {
    width: 46px;
    height: 38px;
    flex-shrink: 0;
  }

  h1 {
    margin: 0;
    font-size: var(--wa-font-size-xl);
    line-height: 1.15;
  }

  h2 {
    margin: 0;
    font-size: var(--wa-font-size-l);
  }

  .subtitle {
    margin: var(--wa-space-3xs) 0 0;
    font-size: var(--wa-font-size-s);
    color: var(--wa-color-text-quiet);
  }

  .actions {
    display: flex;
    gap: var(--wa-space-xs);
  }

  .tabular {
    font-variant-numeric: tabular-nums;
  }
`

export const renderPage = ({subtitle, actions, content}) => html`
  <main class="page">
    <header class="brand-header">
      <div class="brand-title">
        <img src=${webComponentsLogo} alt="Web Components logo" class="brand-logo" />
        <div>
          <h1>Native Example</h1>
          <p class="subtitle">${subtitle}</p>
        </div>
      </div>
      <div class="actions">${actions}</div>
    </header>
    ${content}
  </main>
`
