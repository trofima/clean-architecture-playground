<script>
  import {onMount} from 'svelte'
  import {getApp} from '../app.js'
  import {connectFacade} from '../common/facade.svelte.js'
  import {makeOrderController} from './controller.js'
  import {presentOrder} from './presenter.js'
  import OrderView from './OrderView.svelte'

  // Made for one order: the page makes a new one when the id changes
  let {id} = $props()

  const {orderManagement, navigator} = getApp()
  const order = orderManagement.makeOrder()
  const controller = makeOrderController(order, id)
  const connection = connectFacade({
    presentation: order.presentation,
    present: presentOrder,
    initialize: controller.initialize,
    dispose: order.dispose,
  })

  // Leaving the order any way (Back, the browser's back and forward) asks to confirm losing changes
  onMount(() => navigator.guardLeaving(controller.confirmLeaving))
</script>

<OrderView viewModel={connection.viewModel} {controller} />
