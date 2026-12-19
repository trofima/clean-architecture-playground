<script setup lang="ts">
import {defineAsyncComponent} from 'vue'
import {useUiStore} from './ui.store'

const uiStore = useUiStore()
const LazyAlertDialog = defineAsyncComponent(() => import('@/components/ui/AlertDialog.vue'))
</script>

<template>
  <LazyAlertDialog
    v-if="uiStore.pending"
    open
    :title="uiStore.pending.title"
    :description="uiStore.pending.message"
    :confirm-label="uiStore.pending.confirmLabel"
    :destructive="uiStore.pending.tone === 'danger'"
    @confirm="uiStore.answer(true)"
    @cancel="uiStore.answer(false)"
  />
</template>
