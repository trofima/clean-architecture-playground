import {Atom} from '@borshch/utilities'
import {Order} from './order.js'
import {OrderPresentation} from './order-presentation.js'
import {makeRenderOrder} from './use-cases/render-order.js'
import {makeCloseOrder} from './use-cases/close-order.js'
import {makeConfirmClose} from './use-cases/confirm-close.js'
import {makeChangeOrderField} from './use-cases/change-order-field.js'
import {makeSaveOrder} from './use-cases/save-order.js'
import {makeDisposableFacade} from '../facade/make-disposable-facade.js'

export const makeOrderFacade = ({orderStore, userStore, navigator, notifier, prompter, orderEvents}) => {
  const order = Atom.of(Order.make())
  const lifetime = new AbortController()
  const confirmClose = makeConfirmClose({order, prompter})

  return makeDisposableFacade({
    presentation: order.view(OrderPresentation.fromOrder),
    render: makeRenderOrder({order, orderStore, userStore, lifetime: lifetime.signal}),
    close: makeCloseOrder({confirmClose, navigator, notifier}),
    confirmClose,
    changeField: makeChangeOrderField({order}),
    save: makeSaveOrder({order, orderStore, navigator, notifier, orderEvents, lifetime: lifetime.signal}),
  }, () => lifetime.abort())
}
