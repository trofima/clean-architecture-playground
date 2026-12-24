<script setup lang="ts">
import {computed} from 'vue'
import {useTitle} from '@vueuse/core'
import {useAppDependencies} from '@/common/app-dependencies'
import {useOrder} from './use-order'
import OrderView from './view.vue'

const props = defineProps<{id: string}>()
const {orderManagement} = useAppDependencies()
const current = useOrder(() => props.id, () => orderManagement.makeOrder())
useTitle(computed(() => `Order #${props.id} — Vue Example`))
</script>

<template>
  <OrderView
    v-if="current"
    :view-model="current.viewModel.value"
    :controller="current.controller"
  />
</template>
