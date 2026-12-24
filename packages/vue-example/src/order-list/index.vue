<script setup lang="ts">
import {onActivated, shallowRef, type VNodeRef} from 'vue'
import {useEndReached} from '@/common/use-end-reached'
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

const content = shallowRef<HTMLElement | null>(null)
const setContent: VNodeRef = node => { content.value = node instanceof HTMLElement ? node : null }
useEndReached(content, {canLoad: () => viewModel.value.canLoadMore, load: controller.loadMore})
</script>

<template>
  <OrderListView :view-model="viewModel" :controller="controller" :content-ref="setContent" />
</template>
