<script>
  import {getApp} from '../app.js'
  import {connectFacade} from '../common/facade.svelte.js'
  import {makeOrderListController} from './controller.js'
  import {presentOrderList} from './presenter.js'
  import OrderListView from './OrderListView.svelte'

  // The list lives as long as the app (see makeAppOrderList): this page only presents it, so it doesn't dispose it
  const {orderList} = getApp()
  const controller = makeOrderListController(orderList)
  const connection = connectFacade({
    presentation: orderList.presentation,
    present: presentOrderList,
    initialize: controller.initialize,
  })
</script>

<OrderListView viewModel={connection.viewModel} {controller} />
