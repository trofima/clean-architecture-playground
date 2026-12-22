import type {ReactiveController, ReactiveControllerHost} from 'lit'
import {Task, TaskStatus} from '@lit/task'
import {toErrorInfo} from '../api/api-error.js'
import {fulfillmentStatuses, paymentStatuses, type OrderRecord, type User} from '../api/types.js'
import type {Services} from '../context.js'

export type OrderDetails = Omit<OrderRecord, 'user'> & {user: User}
export type EditableField = 'paymentStatus' | 'fulfillmentStatus' | 'shippingAddress'
export type FieldErrors = Partial<Record<EditableField, {code: string, message: string}>>

// The loaded order, as it is being edited
export interface Editing {
  order: OrderDetails
  original: OrderDetails
  fieldErrors: FieldErrors
  saving: boolean
}

const fieldRules: Record<EditableField, {isValid: (value: string) => boolean, error: {code: string, message: string}}> = {
  paymentStatus: {
    isValid: (value) => (paymentStatuses as readonly string[]).includes(value),
    error: {code: 'not-allowed-value', message: `Payment status must be one of: ${paymentStatuses.join(', ')}`},
  },
  fulfillmentStatus: {
    isValid: (value) => (fulfillmentStatuses as readonly string[]).includes(value),
    error: {code: 'not-allowed-value', message: `Fulfillment status must be one of: ${fulfillmentStatuses.join(', ')}`},
  },
  shippingAddress: {
    isValid: (value) => value.trim() !== '',
    error: {code: 'required', message: 'Shipping address is required'},
  },
}

export const isEditableField = (name: string): name is EditableField => Object.hasOwn(fieldRules, name)

const differs = (value: unknown, original: unknown): boolean =>
  value !== null && typeof value === 'object' && original !== null && typeof original === 'object'
    ? Object.entries(value).some(([key, item]) => differs(item, (original as Record<string, unknown>)[key]))
    : value !== original

const toRecord = ({user, ...rest}: OrderDetails): OrderRecord => ({...rest, user: user.id})

const leaveQuestion = 'Changes will be lost. Are you sure you want to close this order?'

// Loads one order while its host is connected, and edits, saves and closes it
export class OrderController implements ReactiveController {
  readonly #host: ReactiveControllerHost
  readonly #services: () => Services
  #editing?: Editing
  #connected = false

  // Loads the order of the host's id, again whenever the id changes, aborting the load in progress.
  // While saving, the saved order stays: its id is kept as the argument
  readonly loading: Task<[string], OrderDetails>

  constructor(host: ReactiveControllerHost, services: () => Services, orderId: () => string) {
    this.#host = host
    this.#services = services
    this.loading = new Task(host, {
      args: () => [this.#editing?.saving ? this.#editing.order.id : orderId()],
      task: async ([id], {signal}) => {
        const {api} = this.#services()
        const {user: userId, ...record} = await api.getOrder(id, {signal})
        signal.throwIfAborted()
        const user = await api.getUser(userId, {signal})
        signal.throwIfAborted()
        return {...record, user}
      },
      onComplete: (order) => {
        this.#editing = {order, original: structuredClone(order), fieldErrors: {}, saving: false}
      },
    })
    host.addController(this)
  }

  // Only the order loaded last is edited: none while loading another or after a failure
  get editing(): Editing | undefined {
    return this.loading.status === TaskStatus.COMPLETE ? this.#editing : undefined
  }

  get hasChanges() {
    const editing = this.editing
    return Boolean(editing) && differs(editing!.order, editing!.original)
  }

  get canSave() {
    const editing = this.editing
    return Boolean(editing) && !editing!.saving && this.hasChanges && !Object.keys(editing!.fieldErrors).length
  }

  // Reconnected: loads the order anew, as the load was aborted on disconnecting
  hostConnected() {
    this.#connected = true
    if (this.loading.status !== TaskStatus.INITIAL) void this.loading.run()
  }

  // A task outlives its host's connection: its requests are aborted here
  hostDisconnected() {
    this.#connected = false
    this.loading.abort()
  }

  // Invalid values are kept, so the user sees what they typed next to its error
  change(name: EditableField, value: string) {
    const editing = this.editing
    if (!editing || editing.saving) return
    const rule = fieldRules[name]
    const {[name]: _, ...otherErrors} = editing.fieldErrors
    this.#set({
      ...editing,
      order: {...editing.order, [name]: value},
      fieldErrors: rule.isValid(value) ? otherErrors : {...otherErrors, [name]: rule.error},
    })
  }

  async save() {
    const editing = this.editing
    if (!editing || !this.canSave) return
    const {navigation, notifier, orderEvents} = this.#services()
    this.#set({...editing, saving: true})
    const saved = await this.#saveOrder(editing)
    if (!saved) return
    // Saved: the order is as the server answered, and nothing is left to confirm on leaving. Still busy until it is closed
    const order = {...saved, user: editing.order.user}
    this.#set({...editing, saving: true, order, original: structuredClone(order)})
    orderEvents.orderSaved(saved)
    // Left while saving: there is nothing to close
    if (!this.#connected) return
    try {
      await navigation.close()
    } catch (error) {
      // Saved but still open: it can be edited or closed again
      this.#set({...this.#editing!, saving: false})
      await notifier.showError(toErrorInfo(error).message)
    }
  }

  // Answers with the order as saved, or with nothing, when saving failed
  async #saveOrder(editing: Editing) {
    const {api, notifier} = this.#services()
    try {
      return await api.saveOrder(toRecord(editing.order))
    } catch (error) {
      this.#set({...editing, saving: false})
      void notifier.showError(toErrorInfo(error).message)
    }
  }

  // Resolves whether the order may be left; confirmed unsaved changes are discarded
  async confirmLeave() {
    if (!this.hasChanges) return true
    const confirmed = await this.#services().notifier.confirm(leaveQuestion, {variant: 'warning'})
    const editing = this.editing
    if (confirmed && editing) this.#set({...editing, order: structuredClone(editing.original), fieldErrors: {}})
    return confirmed
  }

  async close() {
    if (!await this.confirmLeave()) return
    try {
      await this.#services().navigation.close()
    } catch (error) {
      await this.#services().notifier.showError(toErrorInfo(error).message)
    }
  }

  #set(editing: Editing) {
    this.#editing = editing
    this.#host.requestUpdate()
  }
}
