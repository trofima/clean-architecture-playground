<script setup lang="ts">
import {CheckCircle2, Clock, Loader2, Trash2} from 'lucide-vue-next'
import Badge from '@/components/ui/Badge.vue'
import Button from '@/components/ui/Button.vue'
import type {OrderListController, PresentedOrderListItem} from './presenter'

const props = defineProps<{
  itemData: PresentedOrderListItem
  controller: OrderListController
}>()

const handleOpen = () => {
  if (!props.itemData.updating) void props.controller.open(props.itemData.id)
}

const handleKeyDown = (event: KeyboardEvent) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    handleOpen()
  }
}

const handleRemove = (event: MouseEvent) => {
  event.stopPropagation()
  if (!props.itemData.updating) void props.controller.remove(props.itemData.id)
}
</script>

<template>
  <tr
    tabindex="0"
    :aria-busy="props.itemData.updating || undefined"
    :class="[
      'border-b border-emerald-950/6 transition-colors hover:bg-emerald-50/55 focus-visible:bg-emerald-50/80 focus-visible:outline-none',
      props.itemData.updating ? 'cursor-default opacity-60' : 'cursor-pointer',
    ]"
    @click="handleOpen"
    @keydown="handleKeyDown"
  >
    <td class="px-5 py-4 align-middle">
      <div class="flex items-center gap-3">
        <span
          aria-hidden="true"
          class="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-xs font-bold text-white shadow-xs"
        >
          {{ props.itemData.userInitial || '?' }}
        </span>
        <div>
          <p class="font-semibold text-foreground">{{ props.itemData.userName }}</p>
          <p class="text-xs text-muted-foreground">Order #{{ props.itemData.id }}</p>
        </div>
      </div>
    </td>
    <td class="px-5 py-4 align-middle tabular-nums text-muted-foreground">{{ props.itemData.createdDate }}</td>
    <td class="px-5 py-4 align-middle font-semibold tabular-nums text-emerald-950">{{ props.itemData.sum }}</td>
    <td class="px-5 py-4 align-middle">
      <Badge :variant="props.itemData.paymentTone === 'success' ? 'success' : 'warning'" class="gap-1 px-2.5 py-1">
        <CheckCircle2 v-if="props.itemData.paymentTone === 'success'" class="size-3.5" aria-hidden="true" />
        <Clock v-else class="size-3.5" aria-hidden="true" />
        {{ props.itemData.paymentStatus }}
      </Badge>
    </td>
    <td class="px-5 py-4 align-middle">
      <Badge :variant="props.itemData.fulfillmentTone === 'success' ? 'success' : 'warning'" class="gap-1 px-2.5 py-1">
        <CheckCircle2 v-if="props.itemData.fulfillmentTone === 'success'" class="size-3.5" aria-hidden="true" />
        <Clock v-else class="size-3.5" aria-hidden="true" />
        {{ props.itemData.fulfillmentStatus }}
      </Badge>
    </td>
    <td class="px-5 py-4 text-right align-middle">
      <Loader2
        v-if="props.itemData.updating"
        role="progressbar"
        aria-label="Removing order"
        class="ml-auto size-4 animate-spin text-emerald-600"
      />
      <Button
        v-else
        variant="ghost"
        size="icon"
        aria-label="Delete order"
        class="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
        @click="handleRemove"
      >
        <Trash2 class="size-4" />
      </Button>
    </td>
  </tr>
</template>
