import {css} from 'lit'

// Pages are blocks that still honor `hidden`
export const pageHostStyles = css`
  :host {
    display: block;
  }

  :host([hidden]) {
    display: none;
  }
`

export const sharedStyles = css`
  h2 {
    margin: 0;
    font-size: var(--wa-font-size-l);
  }

  .tabular {
    font-variant-numeric: tabular-nums;
  }

  wa-card {
    width: 100%;
  }
`
