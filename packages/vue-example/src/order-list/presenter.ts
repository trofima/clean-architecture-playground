import type {
  Failure,
  FulfillmentStatus,
  OrderListItem,
  OrderListPresentation,
  PaymentStatus,
} from '@clean-architecture-playground/core'
import {formatDate, formatSum} from '@/common/formatters'

export type StatusTone = 'success' | 'pending'

export interface PresentedOrderListItem {
  id: string
  userName: string
  userInitial: string
  createdDate: string
  sum: string
  paymentStatus: PaymentStatus
  paymentTone: StatusTone
  fulfillmentStatus: FulfillmentStatus
  fulfillmentTone: StatusTone
  updating: boolean
}

export interface OrderListViewModel {
  displayed: number
  total: number
  currentPage: number
  totalPages: number
  loading: boolean
  refreshing: boolean
  isFirstLoad: boolean
  canLoadMore: boolean
  isLoadingMore: boolean
  error: Failure | undefined
  list: PresentedOrderListItem[]
}

export interface OrderListController {
  initialize: () => Promise<void>
  refresh: () => Promise<void>
  loadMore: () => Promise<void>
  remove: (id: string) => Promise<void>
  open: (id: string) => Promise<void>
}

export const presentOrderList = (presentation: OrderListPresentation): OrderListViewModel => {
  const isFirstLoad = presentation.loading === 'list'

  return {
    displayed: presentation.orders.length,
    total: presentation.total,
    currentPage: presentation.page,
    totalPages: presentation.totalPages,
    loading: presentation.loading !== undefined,
    // Loading more orders is shown in the list, not on the refresh button
    refreshing: presentation.loading === 'list' || presentation.loading === 'refresh',
    isFirstLoad,
    canLoadMore: presentation.canLoadMore,
    isLoadingMore: presentation.loading === 'more',
    error: presentation.error,
    list: presentation.orders.map(presentOrder),
  }
}

const presentedOrders = new WeakMap<OrderListItem, PresentedOrderListItem>()

const presentOrder = (order: OrderListItem): PresentedOrderListItem => {
  const existing = presentedOrders.get(order)
  if (existing) return existing

  const {createdDate, sum, userName, ...rest} = order
  const presented: PresentedOrderListItem = {
    ...rest,
    userName: userName ?? '',
    userInitial: userName?.charAt(0).toUpperCase() ?? '',
    createdDate: formatDate(createdDate),
    sum: formatSum(sum),
    paymentTone: presentTone(rest.paymentStatus),
    fulfillmentTone: presentTone(rest.fulfillmentStatus),
  }
  presentedOrders.set(order, presented)
  return presented
}

const presentTone = (status: PaymentStatus | FulfillmentStatus): StatusTone =>
  status === 'paid' || status === 'fulfilled' ? 'success' : 'pending'
