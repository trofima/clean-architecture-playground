<script setup lang="ts">
import Avatar from 'primevue/avatar'
import Button from 'primevue/button'
import ProgressSpinner from 'primevue/progressspinner'
import Tag from 'primevue/tag'
import {CheckCircle2, Clock, Trash2} from 'lucide-vue-next'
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
    :class="['order-row', {'order-row--updating': props.itemData.updating}]"
    @click="handleOpen"
    @keydown="handleKeyDown"
  >
    <td>
      <div class="user-cell">
        <Avatar
          :label="props.itemData.userInitial || '?'"
          shape="circle"
          aria-hidden="true"
          style="background: linear-gradient(135deg, #10b981, #0d9488); color: #ffffff; font-weight: 700;"
        />
        <div>
          <p class="user-name">{{ props.itemData.userName }}</p>
          <p class="user-order-id">Order #{{ props.itemData.id }}</p>
        </div>
      </div>
    </td>
    <td class="muted-cell tabular-nums">{{ props.itemData.createdDate }}</td>
    <td class="sum-cell tabular-nums">{{ props.itemData.sum }}</td>
    <td>
      <Tag
        :severity="props.itemData.paymentTone === 'success' ? 'success' : 'warn'"
        rounded
        class="status-tag"
      >
        <template #icon>
          <CheckCircle2 v-if="props.itemData.paymentTone === 'success'" :size="14" aria-hidden="true" />
          <Clock v-else :size="14" aria-hidden="true" />
        </template>
        {{ props.itemData.paymentStatus }}
      </Tag>
    </td>
    <td>
      <Tag
        :severity="props.itemData.fulfillmentTone === 'success' ? 'success' : 'warn'"
        rounded
        class="status-tag"
      >
        <template #icon>
          <CheckCircle2 v-if="props.itemData.fulfillmentTone === 'success'" :size="14" aria-hidden="true" />
          <Clock v-else :size="14" aria-hidden="true" />
        </template>
        {{ props.itemData.fulfillmentStatus }}
      </Tag>
    </td>
    <td class="actions-cell">
      <ProgressSpinner
        v-if="props.itemData.updating"
        role="progressbar"
        aria-label="Removing order"
        style="width: 18px; height: 18px;"
        stroke-width="6"
      />
      <Button
        v-else
        text
        rounded
        severity="danger"
        aria-label="Delete order"
        @click="handleRemove"
      >
        <template #icon>
          <Trash2 :size="16" />
        </template>
      </Button>
    </td>
  </tr>
</template>
