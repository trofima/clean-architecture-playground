<script>
  import {OrderManagement} from '@clean-architecture-playground/core'
  import {orderStore, userStore, notifier} from '@clean-architecture-playground/dummy-dependencies'
  import {appNavigator} from '../dependencies/navigator.js'
  import {useIntegration} from '../common/integration.js'
  import {presentOrderList} from './presenter.js'
  import OrderListView from './view.svelte'

  const makeOrderListIntegration = () => {
    const orderList = OrderManagement({
      orderStore,
      userStore,
      notifier,
      navigator: appNavigator,
    }).makeOrderList()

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
</script>

<OrderListView viewModel={$viewModel} {controller} />
