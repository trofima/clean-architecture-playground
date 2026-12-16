<script>
  import {getContext, untrack} from 'svelte'
  import {useIntegration} from '../common/integration.js'
  import {presentOrder} from './presenter.js'
  import OrderView from './view.svelte'

  let {orderId} = $props()
  const orderManagement = getContext('orderManagement')

  const makeOrderIntegration = (id) => {
    const order = orderManagement.makeOrder()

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
