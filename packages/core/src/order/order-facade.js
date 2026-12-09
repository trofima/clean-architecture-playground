import {Atom} from '@borshch/utilities'
import {OrderPresentation} from './order-presentation.js'
import {RenderOrder} from './use-cases/render-order.js'
import {CloseOrder} from './use-cases/close-order.js'
import {ChangeOrderField} from './use-cases/change-order-field.js'
import {SaveOrder} from './use-cases/save-order.js'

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
