import {Atom} from '@borshch/utilities'
import {
  RenderOrderList, UpdateOrderList, OpenOrder, RemoveOrderFromList, UpdateOrderInList, OrderListPresentation,
} from './order-list/index.js'
import {RenderOrder, CloseOrder, ChangeOrderField, SaveOrder, OrderPresentation} from './order/index.js'

export const OrderListFacade = ({dataStore, navigator, notifier}) => {
  const presentation = Atom.of(OrderListPresentation.make())
  const updateOrderList = UpdateOrderList({presentation, dataStore, notifier})

  return {
    presentation,
    renderOrderList: RenderOrderList({presentation, updateOrderList}),
    updateOrderList,
    openOrder: OpenOrder({presentation, navigator, notifier}),
    removeOrderFromList: RemoveOrderFromList({presentation, dataStore, notifier}),
    updateOrderInList: UpdateOrderInList({presentation}),
  }
}

export const OrderFacade = ({dataStore, navigator, notifier}) => {
  const presentation = Atom.of(OrderPresentation.make())

  return {
    presentation,
    renderOrder: RenderOrder({presentation, dataStore}),
    closeOrder: CloseOrder({presentation, navigator, notifier}),
    changeOrderField: ChangeOrderField({presentation}),
    saveOrder: SaveOrder({presentation, dataStore, navigator, notifier}),
  }
}
