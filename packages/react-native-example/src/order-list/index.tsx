import {useTheme} from 'react-native-paper'
import {useAppDependencies} from '@/common/app-context'
import {useIntegration} from '@/common/integration'
import {presentOrderList} from './presenter'
import {makeOrderListController} from './controller'
import {usePullToRefresh} from './use-pull-to-refresh'
import {OrderListView} from './view'

export const OrderListScreen = () => {
  const theme = useTheme()
  const {orderList} = useAppDependencies()

  const {viewModel, controller} = useIntegration(() => ({
    controller: makeOrderListController(orderList),
    presentation: orderList.presentation,
    present: presentOrderList,
    dispose: () => orderList.dispose(),
  }))

  const {refreshing, onRefresh} = usePullToRefresh(controller?.refresh)

  return viewModel && controller ? (
    <OrderListView
      viewModel={viewModel}
      controller={controller}
      theme={theme}
      refreshing={refreshing}
      onRefresh={onRefresh}
    />
  ) : null
}
