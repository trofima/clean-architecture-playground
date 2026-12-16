import {formatDate, formatSum} from '../common/formatters.js'

export const presentOrderList = (presentation) => {
  const isSkeleton = presentation.loading && !presentation.orders.length

  return {
    ...presentation,
    displayed: presentation.orders.length,
    currentPage: presentation.page,
    totalPages: Math.ceil(presentation.total / presentation.pageSize),
    isSkeleton,
    canLoadMore: presentation.hasMore && !presentation.loading && !presentation.error,
    isLoadingMore: presentation.loading && !isSkeleton,
    list: isSkeleton
      ? renderSkeletonOrders()
      : presentation.orders.map(({createdDate, sum, userName, ...rest}) => ({
        ...rest,
        userName: userName ?? '',
        createdDate: formatDate(createdDate),
        sum: formatSum(sum),
      })),
  }
}

const renderSkeletonOrders = () => Array(3).fill(undefined).map((_, index) => ({
  id: `placeholder${index}`,
  createdDate: '...',
  userName: '...',
  sum: '...',
  paymentStatus: '...',
  fulfillmentStatus: '...',
  updating: false,
}))
