<script>
  import {OrderManagement} from 'core'
  import {orderStore} from '../dependencies/order-store.js'
  import {userStore} from '../dependencies/user-store.js'
  import {notifier} from '../dependencies/notifier.js'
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
    }
  }

  const {viewModel, controller} = useIntegration(makeOrderListIntegration)
</script>

<OrderListView viewModel={$viewModel} {controller} />
