<script>
  import {getContext} from 'svelte'
  import {useIntegration} from '../common/integration.js'
  import {presentOrderList} from './presenter.js'
  import OrderListView from './view.svelte'

  const orderManagement = getContext('orderManagement')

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
</script>

<OrderListView viewModel={$viewModel} {controller} />
