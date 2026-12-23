<script setup lang="ts">
import {computed} from 'vue'
import Avatar from 'primevue/avatar'
import Button from 'primevue/button'
import ProgressSpinner from 'primevue/progressspinner'
import Tag from 'primevue/tag'
import {CheckCircle2, Clock, Trash2} from 'lucide-vue-next'
import type {OrderListController} from './controller'
import type {PresentedOrderListItem} from './presenter'

const props = defineProps<{
  itemData: PresentedOrderListItem
  controller: OrderListController
}>()

const rowBindings = computed(() => {
  const {itemData, controller} = props
  if (itemData.updating) return {'aria-busy': true}

  return {
    tabindex: 0,
    onClick: () => controller.open(itemData.id),
    onKeydown: (event: KeyboardEvent) => controller.handleKeyDown(itemData.id, event),
  }
})

const statusTags = {
  success: {severity: 'success', icon: CheckCircle2},
  pending: {severity: 'warn', icon: Clock},
} as const
</script>

<template>
  <tr
    v-bind="rowBindings"
    :class="['order-row', {'order-row--updating': itemData.updating}]"
  >
    <td>
      <div class="user-cell">
        <Avatar
          :label="itemData.userInitial"
          shape="circle"
          aria-hidden="true"
          style="background: linear-gradient(135deg, #10b981, #0d9488); color: #ffffff; font-weight: 700;"
        />
        <div>
          <p class="user-name">{{ itemData.userName }}</p>
          <p class="user-order-id">Order #{{ itemData.id }}</p>
        </div>
      </div>
    </td>
    <td class="muted-cell tabular-nums">{{ itemData.createdDate }}</td>
    <td class="sum-cell tabular-nums">{{ itemData.sum }}</td>
    <td>
      <Tag
        :severity="statusTags[itemData.paymentTone].severity"
        rounded
        class="status-tag"
      >
        <template #icon>
          <component :is="statusTags[itemData.paymentTone].icon" :size="14" aria-hidden="true" />
        </template>
        {{ itemData.paymentStatus }}
      </Tag>
    </td>
    <td>
      <Tag
        :severity="statusTags[itemData.fulfillmentTone].severity"
        rounded
        class="status-tag"
      >
        <template #icon>
          <component :is="statusTags[itemData.fulfillmentTone].icon" :size="14" aria-hidden="true" />
        </template>
        {{ itemData.fulfillmentStatus }}
      </Tag>
    </td>
    <td class="actions-cell">
      <ProgressSpinner
        v-if="itemData.updating"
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
        @click="controller.remove(itemData.id, $event)"
      >
        <template #icon>
          <Trash2 :size="16" />
        </template>
      </Button>
    </td>
  </tr>
</template>
