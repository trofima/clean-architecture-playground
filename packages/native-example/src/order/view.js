import {html, unsafeCSS} from 'lit'
import {live} from 'lit/directives/live.js'
import {pageStyles, renderPage} from '../common/page.js'
import styles from './view.css?inline'

export const orderStyles = [pageStyles, unsafeCSS(styles)]

export const renderOrder = (viewModel, handlers) => renderPage({
  subtitle: 'Order Details',
  actions: html`
    <wa-button appearance="outlined" ?disabled=${viewModel.backButton.disabled} @click=${handlers.close}>
      ← ${viewModel.backButton.label}
    </wa-button>
    <wa-button variant="brand" ?disabled=${viewModel.saveButton.disabled} @click=${handlers.save}>
      ${viewModel.saveButton.label}
    </wa-button>
  `,
  content: html`
    <wa-card>${renderContent(viewModel, handlers)}</wa-card>
  `,
})

const renderContent = (viewModel, handlers) => {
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

  return renderOrderData(viewModel, handlers)
}

const renderOrderData = ({data, disabled, fieldErrors}, {change}) => {
  const onChange = ({target: {name, value}}) => change(name, value)
  const errorFor = (name) => fieldErrors[name]?.message ?? ''

  return html`
    <div class="card-header">
      <h2>Order <span class="order-number">#${data.id}</span></h2>
      <wa-badge variant="brand" appearance="filled-outlined" pill class="tabular">$${data.sum}</wa-badge>
    </div>

    <div class="order-parameters">
      <wa-input label="User Name" .value=${data.user} appearance="filled" readonly></wa-input>
      <wa-input label="Sum" class="tabular" .value=${`$${data.sum}`} appearance="filled" readonly></wa-input>
      <wa-input label="Created Date" class="tabular" .value=${data.createdDate} appearance="filled" readonly></wa-input>
      <wa-input label="Updated Date" class="tabular" .value=${data.updatedDate} appearance="filled" readonly></wa-input>

      <wa-select
        label="Payment Status"
        name="paymentStatus"
        .value=${live(data.paymentStatus)}
        ?disabled=${disabled}
        hint=${errorFor('paymentStatus')}
        class=${errorFor('paymentStatus') ? 'invalid' : ''}
        @change=${onChange}
      >
        <wa-option value="unpaid">Unpaid</wa-option>
        <wa-option value="paid">Paid</wa-option>
      </wa-select>

      <wa-select
        label="Fulfillment Status"
        name="fulfillmentStatus"
        .value=${live(data.fulfillmentStatus)}
        ?disabled=${disabled}
        hint=${errorFor('fulfillmentStatus')}
        class=${errorFor('fulfillmentStatus') ? 'invalid' : ''}
        @change=${onChange}
      >
        <wa-option value="pending">Pending</wa-option>
        <wa-option value="fulfilled">Fulfilled</wa-option>
      </wa-select>

      <wa-input
        label="Shipping Address"
        name="shippingAddress"
        class="span-full ${errorFor('shippingAddress') ? 'invalid' : ''}"
        .value=${live(data.shippingAddress ?? '')}
        ?disabled=${disabled}
        hint=${errorFor('shippingAddress')}
        @input=${onChange}
      ></wa-input>

      <wa-input label="Billing Address" class="span-full" .value=${data.billingAddress} appearance="filled" readonly></wa-input>
    </div>
  `
}
