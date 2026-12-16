import styles from './view.css?inline'
import webComponentsLogo from '../assets/web-components-logo.svg'
import {escapeHtml} from '../common/formatters.js'

const renderReadonlyField = (id, label, value, tabular = false) => `
  <div class="field">
    <label for="${id}">${label}</label>
    <input id="${id}" value="${escapeHtml(value)}" ${tabular ? 'class="tabular"' : ''} disabled />
  </div>
`

export const renderOrderShell = () => `
  <style>${styles}</style>
  <main class="page">
    <header class="brand-header">
      <div class="brand-title">
        <img src="${webComponentsLogo}" alt="Web Components logo" class="brand-logo" />
        <div>
          <h1>Native Example</h1>
          <p class="subtitle">Order Details</p>
        </div>
      </div>

      <div class="header-actions">
        <button id="back" type="button" class="btn-secondary" disabled>← Back</button>
        <button id="save" type="button" class="btn-primary" disabled>Save</button>
      </div>
    </header>

    <section class="order-card">
      <div id="order-content"></div>
    </section>
  </main>
`

export const renderOrderDataView = ({
  id, createdDate, updatedDate, user, sum, paymentStatus, fulfillmentStatus, shippingAddress, billingAddress,
}) => `
  <div id="order-data" class="order-data">
    <div class="card-header">
      <h2>
        Order <span id="order-id" class="order-number">#${escapeHtml(id)}</span>
      </h2>
      <span class="sum-pill">$${escapeHtml(sum)}</span>
    </div>

    <div class="order-parameters">
      ${renderReadonlyField('user-name', 'User Name', user)}
      ${renderReadonlyField('sum', 'Sum', `$${sum}`, true)}
      ${renderReadonlyField('created-date', 'Created Date', createdDate, true)}
      ${renderReadonlyField('updated-date', 'Updated Date', updatedDate, true)}

      <div class="field">
        <label for="payment-status">Payment Status</label>
        <select id="payment-status" name="paymentStatus" data-editable>
          <option value="unpaid" ${paymentStatus === 'unpaid' ? 'selected' : ''}>Unpaid</option>
          <option value="paid" ${paymentStatus === 'paid' ? 'selected' : ''}>Paid</option>
        </select>
        <p class="field-error" data-error-for="paymentStatus" hidden></p>
      </div>

      <div class="field">
        <label for="fulfillment-status">Fulfillment Status</label>
        <select id="fulfillment-status" name="fulfillmentStatus" data-editable>
          <option value="pending" ${fulfillmentStatus === 'pending' ? 'selected' : ''}>Pending</option>
          <option value="fulfilled" ${fulfillmentStatus === 'fulfilled' ? 'selected' : ''}>Fulfilled</option>
        </select>
        <p class="field-error" data-error-for="fulfillmentStatus" hidden></p>
      </div>

      <div class="field span-full">
        <label for="shipping-address">Shipping Address</label>
        <input id="shipping-address" name="shippingAddress" type="text" value="${escapeHtml(shippingAddress)}" data-editable />
        <p class="field-error" data-error-for="shippingAddress" hidden></p>
      </div>

      <div class="field span-full">
        <label for="billing-address">Billing Address</label>
        <input id="billing-address" type="text" value="${escapeHtml(billingAddress)}" disabled />
      </div>
    </div>
  </div>
`

export const renderOrderLoadingView = () => `
  <div class="loading-state" role="status">
    <span class="spinner" aria-hidden="true"></span>
    <p>Loading order...</p>
  </div>
`

export const renderOrderErrorView = ({title, description}) => `
  <div class="error-state" role="alert">
    <strong>${escapeHtml(title)}</strong>
    <p>${escapeHtml(description)}</p>
  </div>
`
