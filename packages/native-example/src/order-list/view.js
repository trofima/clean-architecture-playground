import styles from './view.css?inline'
import webComponentsLogo from '../assets/web-components-logo.svg'
import deleteIcon from '../assets/delete.svg'
import {escapeHtml} from '../common/formatters.js'

const statusTone = (status) =>
  status === 'paid' || status === 'fulfilled' ? 'success' : 'pending'

export const renderOrderListShell = () => `
  <style>${styles}</style>
  <main class="page">
    <header class="brand-header">
      <div class="brand-title">
        <img src="${webComponentsLogo}" alt="Web Components logo" class="brand-logo" />
        <div>
          <h1>Native Example</h1>
          <p class="subtitle">Clean Architecture Playground</p>
        </div>
      </div>

      <button id="refresh" type="button" class="btn-primary">Refresh orders</button>
    </header>

    <section class="orders-card" aria-label="Order list">
      <div class="toolbar">
        <h2>Order List</h2>
        <span class="count-pill">
          Total orders: <strong id="total-count">0</strong>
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

      <div id="list-content"></div>
    </section>

    <div id="load-more-slot"></div>
    <p id="loading-more" class="loading-more" role="status" hidden>Loading more orders...</p>
  </main>
`

export const renderOrderListItems = (list, isSkeleton) => `
  <ul class="order-list">
    ${list.map((item) => renderOrderItem(item, isSkeleton)).join('')}
  </ul>
`

export const renderOrderItem = (
  {id, createdDate, userName, sum, paymentStatus, fulfillmentStatus, updating},
  isSkeleton,
) => `
  <li
    class="order-item ${updating ? 'updating' : ''} ${isSkeleton ? 'skeleton' : ''}"
    data-order-id="${escapeHtml(id)}"
    role="button"
    tabindex="${isSkeleton ? -1 : 0}"
  >
    <div class="cell user-cell">
      ${isSkeleton
        ? '<span class="shimmer bar-lg"></span>'
        : `<span class="user-name">${escapeHtml(userName)}</span>`}
    </div>

    <div class="cell muted tabular">
      ${isSkeleton
        ? '<span class="shimmer bar-md"></span>'
        : escapeHtml(createdDate)}
    </div>

    <div class="cell sum tabular">
      ${isSkeleton
        ? '<span class="shimmer bar-sm"></span>'
        : `$${escapeHtml(sum)}`}
    </div>

    <div class="cell">
      ${isSkeleton
        ? '<span class="shimmer bar-pill"></span>'
        : `<span class="badge ${statusTone(paymentStatus)}">${escapeHtml(paymentStatus)}</span>`}
    </div>

    <div class="cell">
      ${isSkeleton
        ? '<span class="shimmer bar-pill"></span>'
        : `<span class="badge ${statusTone(fulfillmentStatus)}">${escapeHtml(fulfillmentStatus)}</span>`}
    </div>

    <div class="cell actions">
      ${isSkeleton
        ? ''
        : `
          <button
            type="button"
            class="delete-button delete-action"
            aria-label="Delete order"
            data-order-id="${escapeHtml(id)}"
            ${updating ? 'disabled' : ''}
          >
            <img src="${deleteIcon}" alt="" />
          </button>
        `}
    </div>
  </li>
`

export const renderErrorView = ({message, code}) => `
  <div class="error-banner" role="alert">
    <strong>Failed to load orders</strong>
    <p>${escapeHtml(message)}${code ? ` (${escapeHtml(code)})` : ''}</p>
  </div>
`
