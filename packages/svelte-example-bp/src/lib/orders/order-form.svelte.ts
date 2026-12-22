import {toApiError} from '#lib/api/api-error.ts'
import {saveOrder} from '#lib/api/orders.ts'
import {type EditableField, type Order, type OrderChanges, type OrderRecord, validateChanges} from '#lib/api/schemas.ts'
import type {Confirmation} from '#lib/notifications/confirmation.svelte.ts'
import type {Toasts} from '#lib/notifications/toasts.svelte.ts'

interface Dependencies {
  toasts: Toasts
  confirmation: Confirmation
  // Told about each order saved
  onSaved: (order: OrderRecord) => void
  // Leaves the order: rejects with why it could not
  close: () => Promise<void>
}

// Edits a loaded order: its editable fields change, are checked as they change, and are saved together
export class OrderForm {
  #saved = $state.raw<Order>()!
  values = $state.raw<OrderChanges>()!
  // From saving the order until it is closed
  saving = $state(false)

  readonly errors = $derived(validateChanges(this.values))
  readonly hasChanges = $derived(Object.entries(this.values).some(([name, value]) => this.#saved[name as EditableField] !== value))
  readonly canSave = $derived(!this.saving && this.hasChanges && Object.keys(this.errors).length === 0)
  readonly order = $derived<Order>({...this.#saved, ...this.values})

  #dependencies: Dependencies
  #disposed = false

  constructor(order: Order, dependencies: Dependencies) {
    this.#saved = order
    this.values = pickChanges(order)
    this.#dependencies = dependencies
  }

  change<Field extends EditableField>(field: Field, value: OrderChanges[Field]) {
    if (this.saving) return
    this.values = {...this.values, [field]: value}
  }

  // Asks before losing the changes, and drops them when confirmed: an order without changes leaves without asking
  async confirmDiscard() {
    if (!this.hasChanges) return true
    const confirmed = await this.#dependencies.confirmation.ask(
      'Changes will be lost. Are you sure you want to close this order?',
      {type: 'warning'},
    )
    if (confirmed) this.values = pickChanges(this.#saved)
    return confirmed
  }

  async close() {
    if (await this.confirmDiscard()) await this.#leave()
  }

  // Saves the changes, then closes the order. Failing to close leaves it saved, and open for editing again.
  async save() {
    if (!this.canSave) return
    this.saving = true
    const saved = await this.#saveOrder()
    if (!saved) return
    this.#saved = saved
    const {user, ...order} = saved
    this.#dependencies.onSaved({...order, user: user.id})
    // The order may have been left while saving: there is nothing to close then
    if (this.#disposed) return
    if (!await this.#leave()) this.saving = false
  }

  dispose() {
    this.#disposed = true
  }

  // Answers with the order as saved, or with nothing, when saving failed
  async #saveOrder() {
    try {
      return await saveOrder(this.order)
    } catch (error) {
      this.saving = false
      this.#dependencies.toasts.error(toApiError(error).message)
    }
  }

  async #leave() {
    try {
      await this.#dependencies.close()
      return true
    } catch (error) {
      this.#dependencies.toasts.error(toApiError(error).message)
      return false
    }
  }
}

const pickChanges = ({paymentStatus, fulfillmentStatus, shippingAddress}: Order): OrderChanges =>
  ({paymentStatus, fulfillmentStatus, shippingAddress})
