import styles from './view.css?inline'
import {escapeHtml} from '../common/formatters.js'

export const renderOrderShell = () => `
  <style>${styles}</style>
  <div class="order-page">
    <header>
      <button id="back" type="button" disabled>Back</button>
      <button id="save" type="button" disabled>Save</button>
    </header>

    <div id="order-content"></div>
  </div>
`

export const renderOrderDataView = ({
  id, createdDate, updatedDate, user, sum, paymentStatus, fulfillmentStatus, shippingAddress, billingAddress,
}) => `
  <div id="order-data">
    <div class="title">Order #<span id="order-id">${escapeHtml(id)}</span></div>
    <div class="order-parameters">
      <div><label for="user-name">User Name</label><input id="user-name" value="${escapeHtml(user)}" disabled /></div>
      <div><label for="sum">Sum</label><input id="sum" value="$${escapeHtml(sum)}" disabled /></div>
      <div><label for="created-date">Created Date</label><input id="created-date" value="${escapeHtml(createdDate)}" disabled /></div>
      <div><label for="updated-date">Updated Date</label><input id="updated-date" value="${escapeHtml(updatedDate)}" disabled /></div>
      <div>
        <label for="payment-status">Payment Status</label>
        <select id="payment-status" name="paymentStatus" data-editable>
          <option value="unpaid" ${paymentStatus === 'unpaid' ? 'selected' : ''}>Unpaid</option>
          <option value="paid" ${paymentStatus === 'paid' ? 'selected' : ''}>Paid</option>
        </select>
        <p class="field-error" data-error-for="paymentStatus" hidden></p>
      </div>
      <div>
        <label for="fulfillment-status">Fulfillment Status</label>
        <select id="fulfillment-status" name="fulfillmentStatus" data-editable>
          <option value="pending" ${fulfillmentStatus === 'pending' ? 'selected' : ''}>Pending</option>
          <option value="fulfilled" ${fulfillmentStatus === 'fulfilled' ? 'selected' : ''}>Fulfilled</option>
        </select>
        <p class="field-error" data-error-for="fulfillmentStatus" hidden></p>
      </div>
      <div>
        <label for="shipping-address">Shipping Address</label>
        <input id="shipping-address" name="shippingAddress" type="text" value="${escapeHtml(shippingAddress)}" data-editable />
        <p class="field-error" data-error-for="shippingAddress" hidden></p>
      </div>
      <div>
        <label for="billing-address">Billing Address</label>
        <input id="billing-address" type="text" value="${escapeHtml(billingAddress)}" disabled />
      </div>
    </div>
  </div>
`

export const renderOrderLoadingView = () => `
  <div class="loading-state" role="status">
    <p>Loading order...</p>
  </div>
`

export const renderOrderErrorView = ({title, description}) => `
  <div class="error-state" role="alert">
    <strong>${escapeHtml(title)}</strong>
    <p>${escapeHtml(description)}</p>
  </div>
`
