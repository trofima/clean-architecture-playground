import {OrderListPresentation} from '../entities/order-list-presentation.js'

export const RenderOrderList = ({presentation, updateOrderList}) => async ({limit = 5} = {}) => {
  presentation.update(() => OrderListPresentation.make({limit}))
  await updateOrderList()
}
