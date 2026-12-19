<script setup lang="ts">
import {defineAsyncComponent} from 'vue'
import type {VueNotifier} from '@/dependencies/notifier'

const props = defineProps<{notifier: VueNotifier}>()

const LazyAlertDialog = defineAsyncComponent(() => import('@/components/ui/AlertDialog.vue'))
</script>

<template>
  <LazyAlertDialog
    v-if="props.notifier.pending.value"
    open
    :title="props.notifier.pending.value.message"
    :destructive="props.notifier.pending.value.type === 'danger'"
    @confirm="props.notifier.pending.value.resolve(true)"
    @cancel="props.notifier.pending.value.resolve(false)"
  />
</template>
