import {Atom} from '@borshch/utilities'
import {Order} from './order.js'
import {OrderPresentation} from './order-presentation.js'
import {RenderOrder} from './use-cases/render-order.js'
import {CloseOrder} from './use-cases/close-order.js'
import {ConfirmClose} from './use-cases/confirm-close.js'
import {ChangeOrderField} from './use-cases/change-order-field.js'
import {SaveOrder} from './use-cases/save-order.js'
import {makeDisposableFacade} from '../facade/make-disposable-facade.js'

export const OrderFacade = ({orderStore, userStore, navigator, notifier, orderEvents}) => {
  const order = Atom.of(Order.make())
  const lifetime = new AbortController()
  const confirmClose = ConfirmClose({order, notifier})

  return makeDisposableFacade({
    presentation: order.view(OrderPresentation.fromOrder),
    render: RenderOrder({order, orderStore, userStore, lifetime: lifetime.signal}),
    close: CloseOrder({confirmClose, navigator, notifier}),
    confirmClose,
    changeField: ChangeOrderField({order}),
    save: SaveOrder({order, orderStore, navigator, notifier, orderEvents, lifetime: lifetime.signal}),
  }, () => lifetime.abort())
}
