import {useAppDependencies} from '@/common/app-context'
import {useIntegration} from '@/common/integration'
import {useConfirmLeaving} from '@/common/use-confirm-leaving'
import {presentOrder} from './presenter'
import {OrderView, type OrderController} from './view'

export const OrderScreen = ({orderId}: {orderId: string}) => {
  const {orderManagement} = useAppDependencies()

  const makeOrderIntegration = (id: string) => {
    const order = orderManagement.makeOrder()

    const controller: OrderController = {
      initialize: () => order.render(id),
      change: (field, value) => order.changeField(field, value),
      close: () => order.close(),
      confirmClose: () => order.confirmClose(),
      save: () => order.save(),
    }

    return {
      controller,
      presentation: order.presentation,
      present: presentOrder,
      dispose: () => order.dispose(),
    }
  }

  const {viewModel, controller} = useIntegration(makeOrderIntegration, orderId)
  useConfirmLeaving(viewModel?.closeNeedsConfirmation ?? false, controller?.confirmClose)

  return viewModel && controller ? <OrderView viewModel={viewModel} controller={controller} /> : null
}
