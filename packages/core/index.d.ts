import type {IsoDate, PaymentStatus, FulfillmentStatus, OrderRecord, UserRecord} from '@clean-architecture-playground/domain'

// Dependencies

export type RequestOptions = {
  signal?: AbortSignal
}

export type OrderQuery = {
  offset: number
  limit: number
}

export interface OrderStore {
  getOrder(id: string, options?: RequestOptions): Promise<OrderRecord>
  listOrders(query: OrderQuery, options?: RequestOptions): Promise<OrderPage>
  // Answers with the order as saved: the store owns some of its fields, such as updatedDate
  saveOrder(order: OrderRecord): Promise<OrderRecord>
  removeOrder(id: string): Promise<void>
}

export interface UserStore {
  getUser(id: string, options?: RequestOptions): Promise<UserRecord>
  getUsers(ids: string[], options?: RequestOptions): Promise<UserRecord[]>
}

// Where opening and closing lead, and how they look, is up to each app
export interface Navigator {
  openOrder(id: string): Promise<void>
  close(): Promise<void>
}

export type Notification = {
  type: 'error'
  message: string
}

export type ConfirmationOptions = {
  type: 'warning' | 'danger'
}

export interface Notifier {
  notify(notification: Notification): Promise<void>
}

export interface Prompter {
  confirm(message: string, options: ConfirmationOptions): Promise<boolean>
}

export type Dependencies = {
  orderStore: OrderStore
  userStore: UserStore
  navigator: Navigator
  notifier: Notifier
  prompter: Prompter
}

// Records: the enterprise ones come from domain, the order page is what core needs from its store

export type {IsoDate, PaymentStatus, FulfillmentStatus} from '@clean-architecture-playground/domain'
export {OrderRecord, UserRecord} from '@clean-architecture-playground/domain'

export type OrderPage = {
  list: OrderRecord[]
  total: number
}

export declare const OrderPage: {
  make(page: unknown): OrderPage
  getList(page: OrderPage): OrderRecord[]
  getTotal(page: OrderPage): number
  getUniqueUserIds(page: OrderPage): string[]
  isEmpty(page: OrderPage): boolean
}

// Presentations

export type Failure = {
  message: string
  code?: string
}

export interface PresentationContainer<T> {
  get(): T
  get<R, A extends unknown[]>(selector: (presentation: T, ...args: A) => R, ...args: A): R
  subscribe(subscriber: (presentation: T, previous: T) => void): () => void
  unsubscribe(subscriber: (presentation: T, previous: T) => void): void
}

export type EditableOrderField = 'paymentStatus' | 'fulfillmentStatus' | 'shippingAddress'

export type OrderDetails = Omit<OrderRecord, 'user'> & {user: UserRecord}

export type FieldError = Required<Failure>

export type OrderPresentation =
  | {status: undefined}
  | {status: 'loading'}
  | {status: 'failed', error: Failure}
  | {
    status: 'editing' | 'saving'
    order: OrderDetails
    canSave: boolean
    closeNeedsConfirmation: boolean
    fieldErrors: Partial<Record<EditableOrderField, FieldError>>
  }

export type OrderListItem = {
  id: string
  createdDate: IsoDate
  userName: string | undefined
  sum: number
  paymentStatus: PaymentStatus
  fulfillmentStatus: FulfillmentStatus
  updating: boolean
}

export type OrderListPresentation = {
  orders: OrderListItem[]
  total: number
  page: number
  pageSize: number
  totalPages: number
  // Which load is running: of a list showing no orders, of more orders or a refresh of the shown ones
  loading: 'list' | 'more' | 'refresh' | undefined
  hasMore: boolean
  canLoadMore: boolean
  error: Failure | undefined
}

// Facades

export type OrderFacade = {
  presentation: PresentationContainer<OrderPresentation>
  render(id: string): Promise<void>
  close(): Promise<void>
  confirmClose(): Promise<boolean>
  changeField(name: EditableOrderField, value: string): void
  save(): Promise<void>
  dispose(): void
}

export type OrderListFacade = {
  presentation: PresentationContainer<OrderListPresentation>
  render(options?: {pageSize?: number}): Promise<void>
  update(options?: {refresh?: boolean}): Promise<void>
  openOrder(id: string): Promise<void>
  removeOrder(id: string): Promise<void>
  dispose(): void
}

export declare function makeOrderManagement(dependencies: Dependencies): {
  makeOrder(): OrderFacade
  makeOrderList(): OrderListFacade
}

// Errors

export declare class CoreError extends Error {
  constructor(message: string, options?: {code?: string, cause?: unknown})
  code?: string
}

export declare class InputError extends CoreError {}

export declare class OrderStoreError extends CoreError {
  static invalidRecord(name: string, reason: string): OrderStoreError
}

export declare class UserStoreError extends CoreError {}

export declare class NavigatorError extends CoreError {}
