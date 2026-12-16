import {formatDate, formatSum} from '../common/formatters.js'

export const presentOrderList = (presentation) => {
  const isSkeleton = presentation.loading && !presentation.orders.length

  return {
    ...presentation,
    displayed: presentation.orders.length,
    currentPage: presentation.page,
    totalPages: Math.ceil(presentation.total / presentation.pageSize),
    canLoadMore: presentation.hasMore && !presentation.loading && !presentation.error,
    isLoadingMore: presentation.loading && !isSkeleton,
    placeholders: isSkeleton ? placeholders : [],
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
      createdDate: formatDate(createdDate),
      sum: formatSum(sum),
      paymentTone: presentTone(rest.paymentStatus),
      fulfillmentTone: presentTone(rest.fulfillmentStatus),
    })
  }
  return presentedOrders.get(order)
}

const presentTone = (status) => status === 'paid' || status === 'fulfilled' ? 'success' : 'pending'

// Rows shown while the first page loads: they have no order behind them, only a key to render by
const placeholders = ['placeholder0', 'placeholder1', 'placeholder2']
