import {usePreventRemove} from '@react-navigation/native'
import {useIntegration} from '../common/integration.js'
import {useOrderManagement} from '../common/order-management-context.js'
import {appNavigator} from '../dependencies/navigator.js'
import {presentOrder} from './presenter.js'
import {OrderView} from './view.jsx'

export const Order = ({route, navigation}) => {
  const orderId = route.params?.id
  const orderManagement = useOrderManagement()

  const makeOrderIntegration = (id) => {
    const order = orderManagement.makeOrder()

    const controller = {
      initialize: () => order.render(id),
      change: (name, value) => order.changeField(name, value),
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

  usePreventRemove(true, ({data}) => {
    if (appNavigator.consumeProgrammaticClose()) {
      navigation.dispatch(data.action)
      return
    }
    if (controller && !viewModel?.backButton?.disabled) controller.close()
  })

  return viewModel ? <OrderView viewModel={viewModel} controller={controller} /> : null
}
