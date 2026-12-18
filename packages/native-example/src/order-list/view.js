import {html, nothing, unsafeCSS} from 'lit'
import {classMap} from 'lit/directives/class-map.js'
import {repeat} from 'lit/directives/repeat.js'
import {ref} from 'lit/directives/ref.js'
import {pageHostStyles, pageStyles, renderPage} from '../common/page.js'
import styles from './view.css?inline'
import deleteIcon from '../assets/delete.svg'

export const orderListStyles = [pageHostStyles, pageStyles, unsafeCSS(styles)]

export const renderOrderList = (viewModel, controller, observeLoadMore) => renderPage({
  subtitle: 'Clean Architecture Playground',
  actions: html`
    <wa-button variant="brand" ?disabled=${viewModel.refreshButton.disabled} @click=${controller.refresh}>
      ${viewModel.refreshButton.label}
    </wa-button>
  `,
  content: html`
    <wa-card aria-label="Order list">
      <!-- Sticky, so paging stays in sight while the list scrolls infinitely -->
      <div class="list-head">
        <div class="toolbar">
          <h2>Order List</h2>
          <span class="paging">
            Page <strong class="tabular">${viewModel.currentPage}/${viewModel.totalPages}</strong>
            · <strong class="tabular">${viewModel.displayed}</strong> of <strong class="tabular">${viewModel.total}</strong>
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

      ${viewModel.error ? renderError(viewModel.error) : html`
        <ul class="order-list">
          ${repeat(
            viewModel.list,
            ({id}) => id,
            (item) => viewModel.isSkeleton ? renderSkeletonItem() : renderOrderItem(item, controller),
          )}
        </ul>
      `}
    </wa-card>

    ${viewModel.canLoadMore
      ? html`<div class="load-more-trigger" aria-hidden="true" ${ref(observeLoadMore)}></div>`
      : nothing}
    <p class="loading-more" role="status">
      ${viewModel.isLoadingMore ? html`<wa-spinner></wa-spinner> Loading more orders...` : nothing}
    </p>
  `,
})

const renderOrderItem = (
  {id, createdDate, userName, sum, paymentStatus, paymentTone, fulfillmentStatus, fulfillmentTone, updating},
  controller,
) => html`
  <li
    class=${classMap({'order-item': true, updating})}
    role="button"
    tabindex="0"
    data-order-id=${id}
    @click=${controller.open}
    @keydown=${controller.openByKey}
  >
    <span class="cell user-name">${userName}</span>
    <span class="cell muted tabular">${createdDate}</span>
    <span class="cell sum tabular">${sum}</span>
    <span class="cell">
      <wa-badge variant=${paymentTone} appearance="filled-outlined" pill>${paymentStatus}</wa-badge>
    </span>
    <span class="cell">
      <wa-badge variant=${fulfillmentTone} appearance="filled-outlined" pill>${fulfillmentStatus}</wa-badge>
    </span>
    <span class="cell actions">
      <wa-button
        appearance="plain"
        variant="danger"
        size="s"
        ?disabled=${updating}
        data-order-id=${id}
        @click=${controller.remove}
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

const renderError = ({title, description}) => html`
  <wa-callout variant="danger" role="alert">
    <strong>${title}</strong><br />
    ${description}
  </wa-callout>
`
