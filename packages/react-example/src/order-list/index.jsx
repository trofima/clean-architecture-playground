import {useIntegration} from '../common/integration.js'
import {useOrderManagement} from '../common/order-management-context.js'
import {presentOrderList} from './presenter.js'
import {OrderListView} from './view.jsx'

export const OrderList = () => {
  const orderManagement = useOrderManagement()

  const makeOrderListIntegration = () => {
    const orderList = orderManagement.makeOrderList()

    const controller = {
      initialize: () => orderList.render(),
      refresh: () => orderList.update({refresh: true}),
      loadMore: () => orderList.update(),
      remove: (id) => orderList.removeOrder(id),
      open: (id) => orderList.openOrder(id),
    }

    return {
      controller,
      presentation: orderList.presentation,
      present: presentOrderList,
      dispose: () => orderList.dispose(),
    }
  }

  const {viewModel, controller} = useIntegration(makeOrderListIntegration)

  return viewModel ? <OrderListView viewModel={viewModel} controller={controller} /> : null
}
