import {Atom} from '@borshch/utilities'
import {OrderListPresentation} from './order-list-presentation.js'
import {RenderOrderList} from './use-cases/render-order-list.js'
import {UpdateOrderList} from './use-cases/update-order-list.js'
import {OpenOrder} from './use-cases/open-order.js'
import {RemoveOrderFromList} from './use-cases/remove-order-from-list.js'
import {UpdateOrderInList} from './use-cases/update-order-in-list.js'

export const OrderListFacade = ({dataStore, navigator, notifier}) => {
  const presentation = Atom.of(OrderListPresentation.make())
  const updateOrderList = UpdateOrderList({presentation, dataStore, notifier})

  return {
    presentation,
    render: RenderOrderList({presentation, updateOrderList}),
    update: updateOrderList,
    openOrder: OpenOrder({presentation, navigator, notifier}),
    removeOrder: RemoveOrderFromList({presentation, dataStore, notifier}),
    updateOrder: UpdateOrderInList({presentation}),
  }
}
