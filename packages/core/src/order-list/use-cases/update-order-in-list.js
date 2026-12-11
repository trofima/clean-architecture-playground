import {OrderListPresentation} from '../order-list-presentation.js'
import {assertOrderAvailable} from '../assert-order-available.js'

export const UpdateOrderInList = ({presentation}) => async (id, updates) => {
  assertOrderAvailable(presentation, id)
  presentation.update(OrderListPresentation.updateOrder, {id, updates})
}
