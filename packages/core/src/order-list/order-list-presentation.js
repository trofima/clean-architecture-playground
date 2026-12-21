import {OrderList} from './order-list.js'

export const OrderListPresentation = {
  fromOrderList: (orderList) => ({
    orders: orderList.list,
    total: orderList.total,
    page: OrderList.getPage(orderList),
    pageSize: orderList.limit,
    totalPages: OrderList.getTotalPages(orderList),
    loading: OrderList.getLoading(orderList),
    hasMore: OrderList.hasMore(orderList),
    canLoadMore: OrderList.canLoadMore(orderList),
    error: orderList.error,
  }),
}
