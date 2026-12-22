import {
  makeOrderManagement, OrderRecord, OrderPage, UserRecord, CoreError, OrderStoreError,
  type OrderFacade, type OrderListFacade, type OrderPresentation, type OrderListPresentation,
  type OrderStore, type UserStore, type Navigator, type Notifier, type Prompter,
} from 'core'

// Dependencies

const orderRecord: OrderRecord = OrderRecord.make({})
const orderPage: OrderPage = OrderPage.make({})
const userRecords: UserRecord[] = UserRecord.makeList([])
const orderStore: OrderStore = {
  getOrder: async () => orderRecord,
  listOrders: async () => orderPage,
  saveOrder: async (order) => order,
  removeOrder: async () => {},
}
const userStore: UserStore = {getUser: async () => userRecords[0]!, getUsers: async () => userRecords}
const navigator: Navigator = {openOrder: async () => {}, close: async () => {}}
const notifier: Notifier = {notify: async () => {}}
const prompter: Prompter = {confirm: async () => true}

// @ts-expect-error dependencies must implement their contracts
makeOrderManagement({orderStore: {}, userStore, navigator, notifier, prompter})

// App

const orderManagement = makeOrderManagement({orderStore, userStore, navigator, notifier, prompter})
const order: OrderFacade = orderManagement.makeOrder()
const orderList: OrderListFacade = orderManagement.makeOrderList()

// @ts-expect-error the event bus is internal to core
void orderManagement.orderEvents
// @ts-expect-error facades are made by makeOrderManagement only
void import('core').then(({makeOrderFacade: facade}) => facade)

// Order

void order.confirmClose().then((closable: boolean) => closable)
order.changeField('shippingAddress', 'address')
// @ts-expect-error not an editable field
order.changeField('sum', '1')

const orderPresentation: OrderPresentation = order.presentation.get()
if (orderPresentation.status === 'editing') {
  const id: string = orderPresentation.order.id
  const canSave: boolean = orderPresentation.canSave
  const closeNeedsConfirmation: boolean = orderPresentation.closeNeedsConfirmation
  void [id, canSave, closeNeedsConfirmation]
}
if (orderPresentation.status === 'failed') {
  const message: string = orderPresentation.error.message
  void message
}
// @ts-expect-error order is available only after narrowing by status
void orderPresentation.order
// @ts-expect-error status has a closed set of values
if (orderPresentation.status === 'loaded') void 0

const isSaving: boolean = order.presentation.get((presentation) => presentation.status === 'saving')
const statusWithSuffix: string = order.presentation.get((presentation, suffix: string) => `${presentation.status}${suffix}`, '!')
const onOrder = (presentation: OrderPresentation) => void presentation.status
const unsubscribeFromOrder: () => void = order.presentation.subscribe(onOrder)
order.presentation.unsubscribe(onOrder)
void [isSaving, statusWithSuffix, unsubscribeFromOrder]

// Order list

await orderList.render()
await orderList.render({pageSize: 10})
// @ts-expect-error misspelled option
await orderList.render({pageSze: 10})
await orderList.update({refresh: true})
// @ts-expect-error the list updates itself from order events
void orderList.updateOrder

const orderListPresentation: OrderListPresentation = orderList.presentation.get()
const hasMore: boolean = orderListPresentation.hasMore
const canLoadMore: boolean = orderListPresentation.canLoadMore
const totalPages: number = orderListPresentation.totalPages
const listLoading: 'list' | 'more' | 'refresh' | undefined = orderListPresentation.loading
// @ts-expect-error loading tells which load is running
const anyLoading: boolean = orderListPresentation.loading
const total: number = orderList.presentation.get(({total}) => total)
const hasOrder: boolean = orderList.presentation.get((presentation, id: string) => presentation.orders.some((item) => item.id === id), 'id')
// @ts-expect-error selector arguments are checked
orderList.presentation.get((presentation, id: string) => presentation.orders.some((item) => item.id === id), 1)
const unsubscribeFromOrderList: () => void = orderList.presentation.subscribe((presentation) => void presentation.orders[0]?.userName)
// @ts-expect-error internal paging is not exposed
void orderListPresentation.offset
void [hasMore, canLoadMore, totalPages, listLoading, anyLoading, total, hasOrder, unsubscribeFromOrderList]

// Disposal

order.dispose()
orderList.dispose()

// Errors

const error: CoreError = OrderStoreError.invalidRecord('record', 'reason')
void error
