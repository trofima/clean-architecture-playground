<script setup lang="ts">
import {onActivated} from 'vue'
import {useAppDependencies} from '@/common/app-dependencies'
import {useIntegration} from '@/common/integration'
import {makeOrderListController} from './controller'
import {presentOrderList} from './presenter'
import OrderListView from './view.vue'

defineOptions({name: 'OrderList'})

onActivated(() => {
  document.title = 'Order List — Vue Example'
})

const {orderManagement} = useAppDependencies()
const orderList = orderManagement.makeOrderList()

const {viewModel, controller} = useIntegration(() => ({
  controller: makeOrderListController(orderList),
  presentation: orderList.presentation,
  present: presentOrderList,
  dispose: () => orderList.dispose(),
}))
</script>

<template>
  <OrderListView :view-model="viewModel" :controller="controller" />
</template>
