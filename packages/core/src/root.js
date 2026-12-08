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
    render: RenderOrderList({presentation, updateOrderList}),
    update: updateOrderList,
    openOrder: OpenOrder({presentation, navigator, notifier}),
    removeOrder: RemoveOrderFromList({presentation, dataStore, notifier}),
    updateOrder: UpdateOrderInList({presentation}),
  }
}

export const OrderFacade = ({dataStore, navigator, notifier}) => {
  const presentation = Atom.of(OrderPresentation.make())

  return {
    presentation,
    render: RenderOrder({presentation, dataStore}),
    close: CloseOrder({presentation, navigator, notifier}),
    changeField: ChangeOrderField({presentation}),
    save: SaveOrder({presentation, dataStore, navigator, notifier}),
  }
}
