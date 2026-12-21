import {formatDate, formatSum} from '../common/formatters.js'

export const presentOrderList = (presentation) => {
  const isSkeleton = presentation.loading === 'list'

  return {
    ...presentation,
    isSkeleton,
    canLoadMore: presentation.canLoadMore,
    isLoadingMore: presentation.loading === 'more',
    displayed: presentation.orders.length,
    currentPage: presentation.page,
    totalPages: presentation.totalPages,
    refreshButton: {
      // Loading more orders is shown in the list, not on the refresh button
      label: presentation.loading === 'list' || presentation.loading === 'refresh' ? 'Refreshing...' : 'Refresh orders',
      disabled: presentation.loading !== undefined,
    },
    error: presentation.error ? presentError(presentation.error) : undefined,
    list: isSkeleton
      ? renderSkeletonOrders()
      : presentation.orders.map(({createdDate, sum, userName, paymentStatus, fulfillmentStatus, ...rest}) => ({
        ...rest,
        userName: userName ?? '',
        createdDate: formatDate(createdDate),
        sum: formatSum(sum),
        paymentStatus,
        paymentTone: statusTone(paymentStatus),
        fulfillmentStatus,
        fulfillmentTone: statusTone(fulfillmentStatus),
      })),
  }
}

// Done statuses read as success, the rest as still pending
const statusTone = (status) => status === 'paid' || status === 'fulfilled' ? 'success' : 'warning'

const presentError = ({message, code}) => ({
  title: 'Failed to load orders',
  description: code ? `${message} (${code})` : message,
})

const renderSkeletonOrders = () => Array(3).fill(undefined).map((_, index) => ({
  id: `placeholder${index}`,
  createdDate: '...',
  userName: '...',
  sum: '...',
  paymentStatus: '...',
  fulfillmentStatus: '...',
  updating: false,
}))
