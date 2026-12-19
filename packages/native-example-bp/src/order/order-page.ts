import {LitElement, css, html} from 'lit'
import {customElement, property} from 'lit/decorators.js'
import {classMap} from 'lit/directives/class-map.js'
import {live} from 'lit/directives/live.js'
import {consume} from '@lit/context'
import {TaskStatus} from '@lit/task'
import {toErrorInfo} from '../api/api-error.js'
import {servicesContext, type Services} from '../context.js'
import {formatDate, formatSum} from '../shared/formatters.js'
import {pageHostStyles, sharedStyles} from '../shared/styles.js'
import '../shared/app-page.js'
import {OrderController, isEditableField, type Editing} from './order-controller.js'

@customElement('order-page')
export class OrderPage extends LitElement {
  static override styles = [pageHostStyles, sharedStyles, css`
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: var(--wa-space-s);
      margin-bottom: var(--wa-space-l);
    }

    .order-number {
      color: var(--wa-color-brand-on-quiet);
      font-variant-numeric: tabular-nums;
    }

    .fields {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--wa-space-l);
    }

    .wide {
      grid-column: 1 / -1;
    }

    .invalid::part(hint) {
      color: var(--wa-color-danger-on-quiet);
    }

    wa-input.invalid::part(base),
    wa-select.invalid::part(combobox) {
      border-color: var(--wa-color-danger-border-loud);
    }

    .loading {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--wa-space-s);
      padding: var(--wa-space-2xl) 0;
      color: var(--wa-color-text-quiet);
    }

    .loading wa-spinner {
      font-size: var(--wa-font-size-2xl);
    }

    .loading p {
      margin: 0;
    }

    @media (max-width: 640px) {
      .fields {
        grid-template-columns: 1fr;
      }
    }
  `]

  @consume({context: servicesContext})
  @property({attribute: false})
  services!: Services

  @property({attribute: 'order-id'}) orderId = ''

  readonly #order = new OrderController(this, () => this.services, () => this.orderId)
  #releaseLeave?: () => void

  // Leaving any way (Back, browser back/forward, links) asks to confirm unsaved changes
  override connectedCallback() {
    super.connectedCallback()
    this.#releaseLeave = this.services.navigation.guardLeave(() => this.#order.confirmLeave())
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.#releaseLeave?.()
  }

  // A form, so Enter in a field saves like Save does
  override render() {
    const {loading, editing, canSave} = this.#order
    const busy = loading.status === TaskStatus.PENDING || editing?.saving

    return html`
      <form @submit=${this.#submit}>
        <app-page subtitle="Order Details">
          <wa-button slot="actions" appearance="outlined" ?disabled=${busy} @click=${() => this.#order.close()}>
            ← Back
          </wa-button>
          <wa-button slot="actions" type="submit" variant="brand" ?disabled=${!canSave}>
            ${editing?.saving ? 'Saving...' : 'Save'}
          </wa-button>

          <wa-card>
            ${loading.render({
              pending: () => html`
                <div class="loading" role="status">
                  <wa-spinner></wa-spinner>
                  <p>Loading order...</p>
                </div>
              `,
              error: (error) => {
                const {message, code} = toErrorInfo(error)
                return html`
                  <wa-callout variant="danger" role="alert">
                    <strong>Order loading failed with error</strong><br />
                    ${code ? `${message} (${code})` : message}
                  </wa-callout>
                `
              },
              complete: () => this.#renderOrder(editing!),
            })}
          </wa-card>
        </app-page>
      </form>
    `
  }

  #renderOrder({order, fieldErrors: errors, saving: disabled}: Editing) {
    const sum = formatSum(order.sum)
    return html`
      <div class="card-header">
        <h2>Order <span class="order-number">#${order.id}</span></h2>
        <wa-badge variant="brand" appearance="filled-outlined" pill class="tabular">${sum}</wa-badge>
      </div>

      <div class="fields">
        <wa-input label="User Name" .value=${order.user.name} appearance="filled" readonly></wa-input>
        <wa-input label="Sum" class="tabular" .value=${sum} appearance="filled" readonly></wa-input>
        <wa-input label="Created Date" class="tabular" .value=${formatDate(order.createdDate)} appearance="filled" readonly></wa-input>
        <wa-input label="Updated Date" class="tabular" .value=${formatDate(order.updatedDate)} appearance="filled" readonly></wa-input>

        <wa-select
          label="Payment Status"
          name="paymentStatus"
          .value=${live(order.paymentStatus)}
          ?disabled=${disabled}
          hint=${errors.paymentStatus?.message ?? ''}
          class=${classMap({invalid: Boolean(errors.paymentStatus)})}
          @change=${this.#change}
        >
          <wa-option value="unpaid">Unpaid</wa-option>
          <wa-option value="paid">Paid</wa-option>
        </wa-select>

        <wa-select
          label="Fulfillment Status"
          name="fulfillmentStatus"
          .value=${live(order.fulfillmentStatus)}
          ?disabled=${disabled}
          hint=${errors.fulfillmentStatus?.message ?? ''}
          class=${classMap({invalid: Boolean(errors.fulfillmentStatus)})}
          @change=${this.#change}
        >
          <wa-option value="pending">Pending</wa-option>
          <wa-option value="fulfilled">Fulfilled</wa-option>
        </wa-select>

        <wa-input
          label="Shipping Address"
          name="shippingAddress"
          class=${classMap({wide: true, invalid: Boolean(errors.shippingAddress)})}
          .value=${live(order.shippingAddress)}
          ?disabled=${disabled}
          hint=${errors.shippingAddress?.message ?? ''}
          @input=${this.#change}
        ></wa-input>

        <wa-input label="Billing Address" class="wide" .value=${order.user.billingAddress} appearance="filled" readonly></wa-input>
      </div>
    `
  }

  #change = ({target}: Event) => {
    const {name, value} = target as HTMLInputElement
    if (isEditableField(name)) this.#order.change(name, value ?? '')
  }

  // Saved by the app, not posted by the browser
  #submit = (event: SubmitEvent) => {
    event.preventDefault()
    void this.#order.save()
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'order-page': OrderPage
  }
}
