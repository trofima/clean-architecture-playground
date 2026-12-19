<script setup lang="ts">
import {useTitle} from '@vueuse/core'
import {useAppDependencies} from '@/common/app-dependencies'
import {useIntegration} from '@/common/integration'
import {presentOrderList, type OrderListController} from './presenter'
import OrderListView from './view.vue'

useTitle('Order List — Vue Example')

const {orderList} = useAppDependencies()

const makeOrderListIntegration = () => {
  const controller: OrderListController = {
    initialize: () => orderList.renderOnce(),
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
