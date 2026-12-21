import {LitElement, css, html, nothing} from 'lit'
import {customElement, property} from 'lit/decorators.js'
import {classMap} from 'lit/directives/class-map.js'
import {repeat} from 'lit/directives/repeat.js'
import {consume} from '@lit/context'
import {servicesContext, type Services} from '../context.js'
import {formatDate, formatSum} from '../shared/formatters.js'
import {onEndReached} from '../shared/on-end-reached.js'
import {pageHostStyles, sharedStyles} from '../shared/styles.js'
import '../shared/app-page.js'
import deleteIcon from '../assets/delete.svg'
import {OrderListController, type ListedOrder} from './order-list-controller.js'

// Done statuses read as success, the rest as still pending
const toneOf = (status: string) => status === 'paid' || status === 'fulfilled' ? 'success' : 'warning'

const describe = ({message, code}: {message: string, code?: string}) => code ? `${message} (${code})` : message

@customElement('order-list-page')
export class OrderListPage extends LitElement {
  static override styles = [pageHostStyles, sharedStyles, css`
    wa-card::part(body) {
      padding: 0;
    }

    /* Sticky, so paging stays in sight while the list scrolls infinitely */
    .list-head {
      position: sticky;
      top: 0;
      z-index: 1;
      background: var(--wa-color-surface-default);
      border-start-start-radius: calc(var(--wa-panel-border-radius) - var(--wa-panel-border-width));
      border-start-end-radius: calc(var(--wa-panel-border-radius) - var(--wa-panel-border-width));
    }

    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--wa-space-s);
      padding: var(--wa-space-m) var(--wa-space-l);
      border-bottom: var(--wa-border-width-s) solid var(--wa-color-surface-border);
    }

    .paging {
      font-size: var(--wa-font-size-s);
      color: var(--wa-color-text-quiet);
    }

    .paging strong {
      color: var(--wa-color-text-normal);
    }

    .table-head,
    .order {
      display: grid;
      grid-template-columns: 1.6fr 1.4fr 0.9fr 0.9fr 1fr 2.5rem;
      align-items: center;
      gap: var(--wa-space-s);
      padding: var(--wa-space-s) var(--wa-space-l);
    }

    .table-head {
      font-size: var(--wa-font-size-xs);
      font-weight: var(--wa-font-weight-semibold);
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--wa-color-text-quiet);
      background: var(--wa-color-surface-lowered);
      border-bottom: var(--wa-border-width-s) solid var(--wa-color-surface-border);
    }

    ul {
      list-style: none;
      margin: 0;
      padding: 0;
    }

    .order {
      border-bottom: var(--wa-border-width-s) solid var(--wa-color-surface-border);
      cursor: pointer;
      transition: background-color var(--wa-transition-fast, 0.15s) ease;
    }

    .order:last-child {
      border-bottom: none;
    }

    .order:hover {
      background: var(--wa-color-brand-fill-quiet);
    }

    .order:focus-visible {
      outline: var(--wa-focus-ring);
      outline-offset: calc(-1 * var(--wa-focus-ring-width, 3px));
    }

    .order.updating {
      opacity: 0.5;
      pointer-events: none;
    }

    .order.skeleton {
      cursor: default;
    }

    .order.skeleton:hover {
      background: none;
    }

    .cell {
      min-width: 0;
      font-size: var(--wa-font-size-s);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .strong {
      font-weight: var(--wa-font-weight-semibold);
    }

    .muted {
      color: var(--wa-color-text-quiet);
    }

    .row-actions {
      display: flex;
      justify-content: flex-end;
      overflow: visible;
    }

    wa-badge {
      text-transform: capitalize;
    }

    wa-skeleton.lg { width: 80%; }
    wa-skeleton.md { width: 70%; }
    wa-skeleton.sm { width: 50%; }
    wa-skeleton.pill {
      width: 4.5rem;
      --border-radius: var(--wa-border-radius-pill);
    }

    wa-callout {
      margin: var(--wa-space-l);
    }

    .loading-more {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: var(--wa-space-xs);
      min-height: 1.5rem;
      margin: var(--wa-space-m) 0 0;
      font-size: var(--wa-font-size-s);
      color: var(--wa-color-text-quiet);
    }

    @media (max-width: 640px) {
      .table-head {
        display: none;
      }

      .order {
        grid-template-columns: 1fr 1fr;
      }
    }
  `]

  @consume({context: servicesContext})
  @property({attribute: false})
  services!: Services

  readonly #list = new OrderListController(this, () => this.services)
  #stopLoadingMoreOnEnd?: () => void

  override connectedCallback() {
    super.connectedCallback()
    this.#stopLoadingMoreOnEnd = onEndReached(this, {canLoad: () => this.#list.canLoadMore, load: () => this.#list.loadMore()})
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.#stopLoadingMoreOnEnd?.()
  }

  // Reloads the listed orders, dropping a load in progress
  refresh() {
    return this.#list.refresh()
  }

  override render() {
    const {state, page} = this.#list
    const isSkeleton = state.loading === 'list'
    // Loading more orders is shown below the list, not on the refresh button
    const refreshing = state.loading === 'list' || state.loading === 'refresh'

    return html`
      <app-page subtitle="Clean Architecture Playground">
        <wa-button slot="actions" variant="brand" ?disabled=${Boolean(state.loading)} @click=${() => this.#list.refresh()}>
          ${refreshing ? 'Refreshing...' : 'Refresh orders'}
        </wa-button>

        <wa-card aria-label="Order list">
          <div class="list-head">
            <div class="toolbar">
              <h2>Order List</h2>
              <span class="paging" data-testid="paging">
                Page <strong class="tabular">${page}/${Math.ceil(state.total / state.pageSize)}</strong>
                · <strong class="tabular">${state.orders.length}</strong> of <strong class="tabular">${state.total}</strong>
              </span>
            </div>
            <div class="table-head" aria-hidden="true">
              <span>User Name</span>
              <span>Created Date</span>
              <span>Sum</span>
              <span>Payment</span>
              <span>Fulfillment</span>
              <span></span>
            </div>
          </div>

          ${state.error ? html`
            <wa-callout variant="danger" role="alert">
              <strong>Failed to load orders</strong><br />
              ${describe(state.error)}
            </wa-callout>
          ` : html`
            <ul>
              ${isSkeleton
                ? [0, 1, 2].map(() => this.#renderSkeleton())
                : repeat(state.orders, ({id}) => id, (order) => this.#renderOrder(order))}
            </ul>
          `}
        </wa-card>

        <p class="loading-more" role="status">
          ${state.loading === 'more' ? html`<wa-spinner></wa-spinner> Loading more orders...` : nothing}
        </p>
      </app-page>
    `
  }

  #renderOrder({id, createdDate, userName, sum, paymentStatus, fulfillmentStatus, updating}: ListedOrder) {
    const open = () => this.#list.open(id)
    const openByKey = (event: KeyboardEvent) => {
      // Keys pressed on the nested delete button are its own
      if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return
      event.preventDefault()
      void open()
    }
    const remove = (event: Event) => {
      // The button is inside the clickable row
      event.stopPropagation()
      void this.#list.remove(id)
    }

    return html`
      <li
        class=${classMap({order: true, updating})}
        role="button"
        tabindex="0"
        aria-label="Order ${id}"
        aria-disabled=${updating ? 'true' : 'false'}
        @click=${open}
        @keydown=${openByKey}
      >
        <span class="cell strong">${userName ?? ''}</span>
        <span class="cell muted tabular">${formatDate(createdDate)}</span>
        <span class="cell strong tabular">${formatSum(sum)}</span>
        <span class="cell"><wa-badge variant=${toneOf(paymentStatus)} appearance="filled-outlined" pill>${paymentStatus}</wa-badge></span>
        <span class="cell"><wa-badge variant=${toneOf(fulfillmentStatus)} appearance="filled-outlined" pill>${fulfillmentStatus}</wa-badge></span>
        <span class="cell row-actions">
          <wa-button appearance="plain" variant="danger" size="small" ?disabled=${updating} @click=${remove}>
            <wa-icon src=${deleteIcon} label="Delete order"></wa-icon>
          </wa-button>
        </span>
      </li>
    `
  }

  #renderSkeleton() {
    return html`
      <li class="order skeleton" aria-hidden="true">
        <span class="cell"><wa-skeleton effect="sheen" class="lg"></wa-skeleton></span>
        <span class="cell"><wa-skeleton effect="sheen" class="md"></wa-skeleton></span>
        <span class="cell"><wa-skeleton effect="sheen" class="sm"></wa-skeleton></span>
        <span class="cell"><wa-skeleton effect="sheen" class="pill"></wa-skeleton></span>
        <span class="cell"><wa-skeleton effect="sheen" class="pill"></wa-skeleton></span>
        <span class="cell"></span>
      </li>
    `
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'order-list-page': OrderListPage
  }
}
