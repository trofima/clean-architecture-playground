import type {ReactiveController, ReactiveControllerHost} from 'lit'
import {toErrorInfo, type ErrorInfo} from '../api/api-error.js'
import {fulfillmentStatuses, paymentStatuses, type OrderRecord, type User} from '../api/types.js'
import type {Services} from '../context.js'

export type OrderDetails = Omit<OrderRecord, 'user'> & {user: User}
export type EditableField = 'paymentStatus' | 'fulfillmentStatus' | 'shippingAddress'
export type FieldErrors = Partial<Record<EditableField, {code: string, message: string}>>

export type OrderState =
  | {status: 'loading'}
  | {status: 'failed', error: ErrorInfo}
  | {status: 'editing' | 'saving', order: OrderDetails, original: OrderDetails, fieldErrors: FieldErrors}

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
  readonly #orderId: () => string
  #state: OrderState = {status: 'loading'}
  #lifetime = new AbortController()
  #loading?: AbortController
  #loadedId?: string

  constructor(host: ReactiveControllerHost, services: () => Services, orderId: () => string) {
    this.#host = host
    this.#services = services
    this.#orderId = orderId
    host.addController(this)
  }

  get state(): OrderState {
    return this.#state
  }

  get hasChanges() {
    return 'order' in this.#state && differs(this.#state.order, this.#state.original)
  }

  get canSave() {
    return this.#state.status === 'editing' && this.hasChanges && !Object.keys(this.#state.fieldErrors).length
  }

  hostConnected() {
    this.#lifetime = new AbortController()
    this.#loadedId = undefined
  }

  // Loads the host's order on first render and whenever its id changes
  hostUpdate() {
    if (this.#orderId() !== this.#loadedId) void this.load(this.#orderId())
  }

  hostDisconnected() {
    this.#lifetime.abort()
  }

  // A later load wins over an earlier one still in progress; ignored while saving
  async load(id: string) {
    if (this.#state.status === 'saving') return
    this.#loadedId = id
    this.#loading?.abort()
    const loading = this.#loading = new AbortController()
    const signal = AbortSignal.any([this.#lifetime.signal, loading.signal])
    const {api} = this.#services()
    this.#set({status: 'loading'})
    try {
      const {user: userId, ...record} = await api.getOrder(id, {signal})
      signal.throwIfAborted()
      const user = await api.getUser(userId, {signal})
      signal.throwIfAborted()
      const order = {...record, user}
      this.#set({status: 'editing', order, original: structuredClone(order), fieldErrors: {}})
    } catch (error) {
      if (signal.aborted) return
      this.#set({status: 'failed', error: toErrorInfo(error)})
    }
  }

  // Invalid values are kept, so the user sees what they typed next to its error
  change(name: EditableField, value: string) {
    const state = this.#state
    if (state.status !== 'editing') return
    const rule = fieldRules[name]
    const {[name]: _, ...otherErrors} = state.fieldErrors
    this.#set({
      ...state,
      order: {...state.order, [name]: value},
      fieldErrors: rule.isValid(value) ? otherErrors : {...otherErrors, [name]: rule.error},
    })
  }

  async save() {
    const state = this.#state
    if (state.status !== 'editing' || !this.canSave) return
    const {api, navigation, notifier, orderEvents} = this.#services()
    const record = toRecord(state.order)
    this.#set({...state, status: 'saving'})
    try {
      await api.saveOrder(record)
    } catch (error) {
      this.#set({...state, status: 'editing'})
      void notifier.showError(toErrorInfo(error).message)
      return
    }
    // Saved: nothing is left to confirm on leaving. Still busy until the order is closed
    this.#set({...state, status: 'saving', original: structuredClone(state.order)})
    orderEvents.orderSaved(record)
    // Left while saving: there is nothing to close
    if (this.#lifetime.signal.aborted) return
    try {
      await navigation.close()
    } catch (error) {
      // Saved but still open: it can be edited or closed again
      this.#set({...this.#state, status: 'editing'} as OrderState)
      await notifier.showError(toErrorInfo(error).message)
    }
  }

  // Resolves whether the order may be left; confirmed unsaved changes are discarded
  async confirmLeave() {
    if (!this.hasChanges) return true
    const confirmed = await this.#services().notifier.confirm(leaveQuestion, {variant: 'warning'})
    const state = this.#state
    if (confirmed && 'original' in state)
      this.#set({...state, order: structuredClone(state.original), fieldErrors: {}})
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

  #set(state: OrderState) {
    this.#state = state
    this.#host.requestUpdate()
  }
}
