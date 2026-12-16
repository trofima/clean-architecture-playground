import {useIntegration} from '../common/integration.js'
import {useOrderManagement} from '../common/order-management-context.js'
import {presentOrder} from './presenter.js'
import {OrderView} from './view.jsx'

export const Order = ({orderId}) => {
  const orderManagement = useOrderManagement()

  const makeOrderIntegration = (id) => {
    const order = orderManagement.makeOrder()

    const controller = {
      initialize: () => order.render(id),
      change: ({currentTarget: {name, value}}) => order.changeField(name, value),
      close: () => order.close(),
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

  return viewModel ? <OrderView viewModel={viewModel} controller={controller} /> : null
}
