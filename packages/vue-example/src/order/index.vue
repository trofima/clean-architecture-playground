<script setup lang="ts">
import {computed, effectScope, onScopeDispose, shallowRef, watch, type EffectScope} from 'vue'
import {onBeforeRouteLeave, onBeforeRouteUpdate} from 'vue-router'
import {useTitle} from '@vueuse/core'
import {useAppDependencies} from '@/common/app-dependencies'
import {useIntegration} from '@/common/integration'
import {presentOrder, type OrderController, type OrderViewModel} from './presenter'
import OrderView from './view.vue'

const props = defineProps<{id: string}>()

useTitle(computed(() => `Order #${props.id} — Vue Example`))

const {orderManagement} = useAppDependencies()

const makeOrderIntegration = (orderId: string) => {
  const order = orderManagement.makeOrder()

  const controller: OrderController = {
    initialize: () => order.render(orderId),
    change: (field, value) => order.changeField(field, value),
    close: () => order.close(),
    confirmClose: () => order.confirmClose(),
    save: () => order.save(),
  }

  return {
    controller,
    presentation: order.presentation,
    present: presentOrder,
    dispose: () => order.dispose(),
  }
}

const current = shallowRef<{viewModel: {value: OrderViewModel}, controller: OrderController}>()
let activeScope: EffectScope | undefined

const mountOrder = (orderId: string) => {
  activeScope?.stop()
  activeScope = effectScope()
  current.value = activeScope.run(() => useIntegration(makeOrderIntegration, orderId))
}

watch(() => props.id, mountOrder, {immediate: true})
onScopeDispose(() => activeScope?.stop())

onBeforeRouteLeave(() => current.value?.controller.confirmClose() ?? true)
onBeforeRouteUpdate(() => current.value?.controller.confirmClose() ?? true)
</script>

<template>
  <OrderView
    v-if="current"
    :view-model="current.viewModel.value"
    :controller="current.controller"
  />
</template>
