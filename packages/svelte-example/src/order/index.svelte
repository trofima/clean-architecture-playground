<script>
  import {untrack} from 'svelte'
  import {OrderManagement} from '@clean-architecture-playground/core'
  import {orderStore, userStore, notifier} from '@clean-architecture-playground/dummy-dependencies'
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
      dispose: () => order.dispose(),
    }
  }

  const {viewModel, controller} = useIntegration(makeOrderIntegration, untrack(() => orderId))
</script>

<OrderView viewModel={$viewModel} {controller} />
