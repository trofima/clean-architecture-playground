import {useEffect} from 'react'
import {useAppDependencies} from '@/common/app-context'
import {useIntegration} from '@/common/integration'
import {presentOrderList} from './presenter'
import {makeOrderListController} from './controller'
import {OrderListView} from './view'

export const OrderListPage = () => {
  const {orderList} = useAppDependencies()

  useEffect(() => {
    document.title = 'Order List — React Example'
  }, [])

  const {viewModel, controller} = useIntegration(() => ({
    controller: makeOrderListController(orderList),
    presentation: orderList.presentation,
    present: presentOrderList,
    dispose: () => orderList.dispose(),
  }))

  return viewModel && controller ? <OrderListView viewModel={viewModel} controller={controller} /> : null
}
