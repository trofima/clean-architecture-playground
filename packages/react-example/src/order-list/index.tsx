import {useEffect} from 'react'
import {useAppDependencies} from '@/common/app-context'
import {useIntegration} from '@/common/integration'
import {presentOrderList} from './presenter'
import type {OrderListController} from './OrderListItem'
import {OrderListView} from './view'

export const OrderListPage = () => {
  const {orderList} = useAppDependencies()

  useEffect(() => {
    document.title = 'Order List — React Example'
  }, [])

  const makeOrderListIntegration = () => {
    const controller: OrderListController = {
      initialize: () => orderList.renderOnce(),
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

  return viewModel && controller ? <OrderListView viewModel={viewModel} controller={controller} /> : null
}
