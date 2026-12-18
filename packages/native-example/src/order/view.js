import {html, unsafeCSS} from 'lit'
import {classMap} from 'lit/directives/class-map.js'
import {live} from 'lit/directives/live.js'
import {pageHostStyles, pageStyles, renderPage} from '../common/page.js'
import styles from './view.css?inline'

export const orderStyles = [pageHostStyles, pageStyles, unsafeCSS(styles)]

// A form, so Enter in a field saves like the Save button does
export const renderOrder = (viewModel, controller) => html`
  <form @submit=${controller.submit}>${renderOrderPage(viewModel, controller)}</form>
`

const renderOrderPage = (viewModel, controller) => renderPage({
  subtitle: 'Order Details',
  actions: html`
    <wa-button appearance="outlined" ?disabled=${viewModel.backButton.disabled} @click=${controller.close}>
      ← ${viewModel.backButton.label}
    </wa-button>
    <wa-button type="submit" variant="brand" ?disabled=${viewModel.saveButton.disabled}>
      ${viewModel.saveButton.label}
    </wa-button>
  `,
  content: html`
    <wa-card>${renderContent(viewModel, controller)}</wa-card>
  `,
})

const renderContent = (viewModel, controller) => {
  if (viewModel.state === 'loading') return html`
    <div class="loading-state" role="status">
      <wa-spinner></wa-spinner>
      <p>Loading order...</p>
    </div>
  `

  if (viewModel.state === 'error') return html`
    <wa-callout variant="danger" role="alert">
      <strong>${viewModel.error.title}</strong><br />
      ${viewModel.error.description}
    </wa-callout>
  `

  return renderOrderData(viewModel, controller)
}

const renderOrderData = ({data, disabled, fields}, controller) => html`
  <div class="card-header">
    <h2>Order <span class="order-number">#${data.id}</span></h2>
    <wa-badge variant="brand" appearance="filled-outlined" pill class="tabular">${data.sum}</wa-badge>
  </div>

  <div class="order-parameters">
    <wa-input label="User Name" .value=${data.user} appearance="filled" readonly></wa-input>
    <wa-input label="Sum" class="tabular" .value=${data.sum} appearance="filled" readonly></wa-input>
    <wa-input label="Created Date" class="tabular" .value=${data.createdDate} appearance="filled" readonly></wa-input>
    <wa-input label="Updated Date" class="tabular" .value=${data.updatedDate} appearance="filled" readonly></wa-input>

    <wa-select
      label="Payment Status"
      name="paymentStatus"
      .value=${live(data.paymentStatus)}
      ?disabled=${disabled}
      hint=${fields.paymentStatus.error}
      class=${classMap({invalid: fields.paymentStatus.invalid})}
      @change=${controller.change}
    >
      <wa-option value="unpaid">Unpaid</wa-option>
      <wa-option value="paid">Paid</wa-option>
    </wa-select>

    <wa-select
      label="Fulfillment Status"
      name="fulfillmentStatus"
      .value=${live(data.fulfillmentStatus)}
      ?disabled=${disabled}
      hint=${fields.fulfillmentStatus.error}
      class=${classMap({invalid: fields.fulfillmentStatus.invalid})}
      @change=${controller.change}
    >
      <wa-option value="pending">Pending</wa-option>
      <wa-option value="fulfilled">Fulfilled</wa-option>
    </wa-select>

    <wa-input
      label="Shipping Address"
      name="shippingAddress"
      class=${classMap({'span-full': true, invalid: fields.shippingAddress.invalid})}
      .value=${live(data.shippingAddress)}
      ?disabled=${disabled}
      hint=${fields.shippingAddress.error}
      @input=${controller.change}
    ></wa-input>

    <wa-input label="Billing Address" class="span-full" .value=${data.billingAddress} appearance="filled" readonly></wa-input>
  </div>
`
