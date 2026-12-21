import {formatDate, formatSum} from '../common/formatters.js'

export const presentOrderList = (presentation) => {
  const isSkeleton = presentation.loading === 'list'

  return {
    isSkeleton,
    canLoadMore: presentation.canLoadMore,
    isLoadingMore: presentation.loading === 'more',
    paging: {
      currentPage: presentation.page,
      totalPages: presentation.totalPages,
      displayed: presentation.orders.length,
      total: presentation.total,
    },
    refreshButton: {
      // Loading more orders is shown in the list, not on the refresh button
      label: presentation.loading === 'list' || presentation.loading === 'refresh' ? 'Refreshing...' : 'Refresh orders',
      disabled: presentation.loading !== undefined,
    },
    error: presentation.error ? presentError(presentation.error) : undefined,
    list: isSkeleton ? makeSkeletonOrders() : presentation.orders.map(presentOrder),
  }
}

const presentOrder = ({id, createdDate, userName, sum, paymentStatus, fulfillmentStatus, updating}) => ({
  id,
  userName: userName ?? '',
  createdDate: formatDate(createdDate),
  sum: formatSum(sum),
  paymentStatus,
  paymentTone: presentTone(paymentStatus),
  fulfillmentStatus,
  fulfillmentTone: presentTone(fulfillmentStatus),
  updating,
})

// Done statuses read as success, the rest as still pending
const presentTone = (status) => status === 'paid' || status === 'fulfilled' ? 'success' : 'pending'

const presentError = ({message, code}) => ({
  title: 'Failed to load orders',
  description: code ? `${message} (${code})` : message,
})

const makeSkeletonOrders = () => Array(3).fill(undefined).map((_, index) => ({
  id: `placeholder${index}`,
  createdDate: '...',
  userName: '...',
  sum: '...',
  paymentStatus: '...',
  fulfillmentStatus: '...',
  updating: false,
}))
