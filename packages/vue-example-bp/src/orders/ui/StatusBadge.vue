<script setup lang="ts">
import {computed} from 'vue'
import {CheckCircle2, Clock} from 'lucide-vue-next'
import Badge from '@/components/ui/Badge.vue'
import type {FulfillmentStatus, PaymentStatus} from '../data-access/order'

const props = defineProps<{status: PaymentStatus | FulfillmentStatus}>()

const isPositive = computed(() => props.status === 'paid' || props.status === 'fulfilled')
</script>

<template>
  <Badge :variant="isPositive ? 'success' : 'warning'" class="gap-1 px-2.5 py-1">
    <CheckCircle2 v-if="isPositive" class="size-3.5" aria-hidden="true" />
    <Clock v-else class="size-3.5" aria-hidden="true" />
    {{ props.status }}
  </Badge>
</template>
