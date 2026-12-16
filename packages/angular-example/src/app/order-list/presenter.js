import {formatDate, formatSum} from '../common/formatters.js'

export const presentOrderList = (presentation) => {
  const isFirstLoad = presentation.loading && !presentation.orders.length

  return {
    ...presentation,
    displayed: presentation.orders.length,
    currentPage: presentation.page,
    totalPages: Math.ceil(presentation.total / presentation.pageSize),
    canLoadMore: presentation.hasMore && !presentation.loading && !presentation.error,
    isLoadingMore: presentation.loading && !isFirstLoad,
    list: presentation.orders.map(presentOrder),
  }
}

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
