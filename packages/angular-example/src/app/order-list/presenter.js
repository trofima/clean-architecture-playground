import {formatDate, formatSum} from '../common/formatters.js'

export const presentOrderList = (presentation) => ({
  ...presentation,
  loading: presentation.loading !== undefined,
  // Loading more orders is shown in the list, not on the refresh button
  refreshing: presentation.loading === 'list' || presentation.loading === 'refresh',
  displayed: presentation.orders.length,
  currentPage: presentation.page,
  totalPages: presentation.totalPages,
  canLoadMore: presentation.canLoadMore,
  isLoadingMore: presentation.loading === 'more',
  list: presentation.orders.map(presentOrder),
})

// Core keeps the same object for an order that did not change, so its item is presented once:
// unchanged items keep their identity and their components are not re-rendered
const presentedOrders = new WeakMap()

const presentOrder = (order) => {
  if (!presentedOrders.has(order)) {
    const {createdDate, sum, userName, ...rest} = order
    presentedOrders.set(order, {
      ...rest,
      userName: userName ?? '',
      userInitial: userName?.charAt(0).toUpperCase() ?? '',
      createdDate: formatDate(createdDate),
      sum: formatSum(sum),
      paymentTone: presentTone(rest.paymentStatus),
      fulfillmentTone: presentTone(rest.fulfillmentStatus),
    })
  }
  return presentedOrders.get(order)
}

const presentTone = (status) => status === 'paid' || status === 'fulfilled' ? 'success' : 'pending'
