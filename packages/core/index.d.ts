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
  saveOrder(order: OrderRecord): Promise<void>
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
  showNotification(notification: Notification): Promise<void>
  confirm(message: string, options: ConfirmationOptions): Promise<boolean>
}

export type Dependencies = {
  orderStore: OrderStore
  userStore: UserStore
  navigator: Navigator
  notifier: Notifier
}

// Records

export type IsoDate = string

export type PaymentStatus = 'paid' | 'unpaid'

export type FulfillmentStatus = 'pending' | 'fulfilled'

export type OrderRecord = {
  id: string
  createdDate: IsoDate
  updatedDate: IsoDate
  user: string
  sum: number
  paymentStatus: PaymentStatus
  fulfillmentStatus: FulfillmentStatus
  shippingAddress: string
}

export declare const OrderRecord: {
  paymentStatuses: PaymentStatus[]
  fulfillmentStatuses: FulfillmentStatus[]
  make(record: unknown): OrderRecord
}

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

export type UserRecord = {
  id: string
  name: string
  billingAddress: string
}

export declare const UserRecord: {
  make(record: unknown): UserRecord
  makeList(records: unknown): UserRecord[]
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
  loading: boolean
  hasMore: boolean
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

export declare function OrderManagement(dependencies: Dependencies): {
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

export declare class UserStoreError extends CoreError {
  static invalidRecord(name: string, reason: string): UserStoreError
}

export declare class NavigatorError extends CoreError {}
