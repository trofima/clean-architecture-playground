<script setup>
import {inject} from 'vue'
import {useIntegration} from '../common/integration.js'
import {presentOrderList} from './presenter.js'
import OrderListView from './view.vue'

const orderManagement = inject('orderManagement')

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

<template>
  <OrderListView :view-model="viewModel" :controller="controller" />
</template>
