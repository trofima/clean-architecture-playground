import {OrderList} from '../order-list.js'

export const makeRenderOrderList = ({orderList, updateOrderList}) => async ({pageSize} = {}) => {
  orderList.update(() => OrderList.make({limit: pageSize}))
  await updateOrderList({refresh: true})
}
