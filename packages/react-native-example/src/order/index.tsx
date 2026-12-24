import {useTheme} from 'react-native-paper'
import {useAppDependencies} from '@/common/app-context'
import {useIntegration} from '@/common/integration'
import {useConfirmLeaving} from '@/common/use-confirm-leaving'
import {presentOrder} from './presenter'
import {makeOrderController} from './controller'
import {OrderView} from './view'

export const OrderScreen = ({orderId}: {orderId: string}) => {
  const theme = useTheme()
  const {orderManagement} = useAppDependencies()

  const makeOrderIntegration = (id: string) => {
    const order = orderManagement.makeOrder()

    return {
      controller: makeOrderController(order, id),
      presentation: order.presentation,
      present: presentOrder,
      dispose: () => order.dispose(),
    }
  }

  const {viewModel, controller} = useIntegration(makeOrderIntegration, orderId)
  useConfirmLeaving(viewModel?.closeNeedsConfirmation ?? false, controller?.confirmClose)

  return viewModel && controller ? <OrderView viewModel={viewModel} controller={controller} theme={theme} /> : null
}
