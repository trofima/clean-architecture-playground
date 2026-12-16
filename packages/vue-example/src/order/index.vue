<script setup>
import {inject} from 'vue'
import {useIntegration} from '../common/integration.js'
import {presentOrder} from './presenter.js'
import OrderView from './view.vue'

const {orderId} = defineProps({
  orderId: {
    type: String,
    default: '',
  },
})

const orderManagement = inject('orderManagement')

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

const {viewModel, controller} = useIntegration(makeOrderIntegration, orderId)
</script>

<template>
  <OrderView :view-model="viewModel" :controller="controller" />
</template>
