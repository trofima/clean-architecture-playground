import {html, nothing, unsafeCSS} from 'lit'
import {repeat} from 'lit/directives/repeat.js'
import {ref} from 'lit/directives/ref.js'
import {pageStyles, renderPage} from '../common/page.js'
import styles from './view.css?inline'
import deleteIcon from '../assets/delete.svg'

export const orderListStyles = [pageStyles, unsafeCSS(styles)]

export const renderOrderList = (viewModel, handlers) => renderPage({
  subtitle: 'Clean Architecture Playground',
  actions: html`
    <wa-button variant="brand" ?disabled=${viewModel.loading} @click=${handlers.refresh}>
      ${viewModel.loading ? 'Refreshing...' : 'Refresh orders'}
    </wa-button>
  `,
  content: html`
    <wa-card aria-label="Order list">
      <div slot="header" class="toolbar">
        <h2>Order List</h2>
        <wa-badge variant="brand" appearance="filled-outlined" pill>
          Total orders: <strong class="tabular">${viewModel.total}</strong>
        </wa-badge>
      </div>

      <div class="table-head" aria-hidden="true">
        <span>User Name</span>
        <span>Created Date</span>
        <span>Sum</span>
        <span>Payment</span>
        <span>Fulfillment</span>
        <span></span>
      </div>

      ${viewModel.error ? renderError(viewModel.error) : html`
        <ul class="order-list">
          ${repeat(
            viewModel.list,
            ({id}) => id,
            (item) => viewModel.isSkeleton ? renderSkeletonItem() : renderOrderItem(item, handlers),
          )}
        </ul>
      `}
    </wa-card>

    ${viewModel.canLoadMore
      ? html`<div class="load-more-trigger" aria-hidden="true" ${ref(handlers.observeLoadMore)}></div>`
      : nothing}
    <p class="loading-more" role="status">
      ${viewModel.isLoadingMore ? html`<wa-spinner></wa-spinner> Loading more orders...` : nothing}
    </p>
  `,
})

const statusVariant = (status) =>
  status === 'paid' || status === 'fulfilled' ? 'success' : 'warning'

const renderOrderItem = (
  {id, createdDate, userName, sum, paymentStatus, fulfillmentStatus, updating},
  {open, remove},
) => html`
  <li
    class="order-item ${updating ? 'updating' : ''}"
    role="button"
    tabindex="0"
    @click=${() => open(id)}
    @keydown=${(event) => {
      if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return
      event.preventDefault()
      open(id)
    }}
  >
    <span class="cell user-name">${userName}</span>
    <span class="cell muted tabular">${createdDate}</span>
    <span class="cell sum tabular">$${sum}</span>
    <span class="cell">
      <wa-badge variant=${statusVariant(paymentStatus)} appearance="filled-outlined" pill>${paymentStatus}</wa-badge>
    </span>
    <span class="cell">
      <wa-badge variant=${statusVariant(fulfillmentStatus)} appearance="filled-outlined" pill>${fulfillmentStatus}</wa-badge>
    </span>
    <span class="cell actions" @click=${(event) => event.stopPropagation()}>
      <wa-button
        appearance="plain"
        variant="danger"
        size="s"
        ?disabled=${updating}
        @click=${() => remove(id)}
      >
        <wa-icon src=${deleteIcon} label="Delete order"></wa-icon>
      </wa-button>
    </span>
  </li>
`

const renderSkeletonItem = () => html`
  <li class="order-item skeleton" aria-hidden="true">
    <span class="cell"><wa-skeleton effect="sheen" class="bar-lg"></wa-skeleton></span>
    <span class="cell"><wa-skeleton effect="sheen" class="bar-md"></wa-skeleton></span>
    <span class="cell"><wa-skeleton effect="sheen" class="bar-sm"></wa-skeleton></span>
    <span class="cell"><wa-skeleton effect="sheen" class="bar-pill"></wa-skeleton></span>
    <span class="cell"><wa-skeleton effect="sheen" class="bar-pill"></wa-skeleton></span>
    <span class="cell"></span>
  </li>
`

const renderError = ({message, code}) => html`
  <wa-callout variant="danger" role="alert">
    <strong>Failed to load orders</strong><br />
    ${message}${code ? ` (${code})` : ''}
  </wa-callout>
`
