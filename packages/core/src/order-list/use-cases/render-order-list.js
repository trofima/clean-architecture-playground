import {OrderListPresentation} from '../order-list-presentation.js'

export const RenderOrderList = ({presentation, updateOrderList}) => async ({limit} = {}) => {
  presentation.update(() => OrderListPresentation.make({limit}))
  await updateOrderList({refresh: true})
}
