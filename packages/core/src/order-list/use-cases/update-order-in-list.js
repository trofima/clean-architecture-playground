import {OrderList} from '../order-list.js'

export const makeUpdateOrderInList = ({orderList}) => ({id, paymentStatus, fulfillmentStatus}) => {
  if (!orderList.get(OrderList.hasOrder, id) || orderList.get(OrderList.isOrderUpdating, id)) return
  orderList.update(OrderList.updateOrder, {id, updates: {paymentStatus, fulfillmentStatus}})
}
