<script>
  import {untrack} from 'svelte'
  import {OrderManagement} from 'core'
  import {orderStore} from '../dependencies/order-store.js'
  import {userStore} from '../dependencies/user-store.js'
  import {notifier} from '../dependencies/notifier.js'
  import {appNavigator} from '../dependencies/navigator.js'
  import {useIntegration} from '../common/integration.js'
  import {presentOrder} from './presenter.js'
  import OrderView from './view.svelte'

  let {orderId} = $props()

  const makeOrderIntegration = (id) => {
    const order = OrderManagement({
      orderStore,
      userStore,
      notifier,
      navigator: appNavigator,
    }).makeOrder()

    const controller = {
      initialize: () => order.render(id),
      change: ({currentTarget: {name, value}}) => order.changeField(name, value),
      close: () => order.close(),
      save: () => order.save(),
    }

    return {
      controller,
      presentation: order.presentation,
      present: presentOrder,
    }
  }

  const {viewModel, controller} = useIntegration(makeOrderIntegration, untrack(() => orderId))
</script>

<OrderView viewModel={$viewModel} {controller} />
