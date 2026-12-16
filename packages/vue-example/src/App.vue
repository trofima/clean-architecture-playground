<script setup>
import {computed, provide, watchEffect} from 'vue'
import {appNavigator} from './dependencies/navigator.js'
import {usePreserveScroll} from './common/preserve-scroll.js'
import OrderList from './order-list/index.vue'
import Order from './order/index.vue'

const {orderManagement} = defineProps({
  orderManagement: {
    type: Object,
    required: true,
  },
})

provide('orderManagement', orderManagement)

const isOrderOpen = computed(() => appNavigator.route.value.pathname === '/order')
const orderId = computed(() => appNavigator.route.value.query.id)

usePreserveScroll(isOrderOpen)

watchEffect(() => {
  if (typeof document === 'undefined') return
  document.title = isOrderOpen.value
    ? `Order #${orderId.value} — Vue Example`
    : 'Order List — Vue Example'
})
</script>

<template>
  <!-- The list stays mounted while an order is open, so it keeps its state and receives order updates -->
  <div :hidden="isOrderOpen">
    <OrderList />
  </div>

  <Order v-if="isOrderOpen" :key="orderId" :order-id="orderId" />
</template>
