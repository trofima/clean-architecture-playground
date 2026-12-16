import styles from './view.css?inline'
import deleteIcon from '../../static/delete.svg'
import {escapeHtml} from '../common/formatters.js'

export const renderOrderListShell = () => `
  <style>${styles}</style>
  <div class="order-list-page">
    <h1>Native (Web Components) Example</h1>
    <div class="order-page-header">
      <h2>Order List</h2>
      <button id="refresh" type="button" class="add-order-button">Refresh orders</button>
    </div>

    <p>Total orders: <span id="total-count">0</span></p>

    <div class="head-of-list">
      <div><p>User Name</p></div>
      <div class="create-date"><p>Created Date</p></div>
      <div class="sum"><p>Sum</p></div>
      <div class="payment-status"><p>Payment Status</p></div>
      <div class="fulfillment-status"><p>Fulfillment Status</p></div>
      <div></div>
    </div>

    <div id="list-content"></div>
    <div id="load-more-slot"></div>
    <p id="loading-more" role="status" hidden>Loading more orders...</p>
  </div>
`

export const renderOrderListItems = (list, isSkeleton) => `
  <ul class="order-list">
    <div class="list">
      ${list.map((item) => renderOrderItem(item, isSkeleton)).join('')}
    </div>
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
    <div><p>${escapeHtml(userName)}</p></div>
    <div><p>${escapeHtml(createdDate)}</p></div>
    <div><p>${isSkeleton ? escapeHtml(sum) : `$${escapeHtml(sum)}`}</p></div>
    <div><p>${escapeHtml(paymentStatus)}</p></div>
    <div><p>${escapeHtml(fulfillmentStatus)}</p></div>
    <div class="delete-button">
      ${isSkeleton
        ? ''
        : `
          <button
            type="button"
            class="delete-action"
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
