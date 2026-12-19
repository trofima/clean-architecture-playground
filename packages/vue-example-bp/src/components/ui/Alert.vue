<script setup lang="ts">
import type {HTMLAttributes} from 'vue'
import {cn} from '@/lib/utils'

const props = withDefaults(defineProps<{
  variant?: 'default' | 'destructive'
  class?: HTMLAttributes['class']
}>(), {
  variant: 'default',
  class: undefined,
})
</script>

<template>
  <div
    role="alert"
    :class="cn(
      'relative flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-sm [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0',
      props.variant === 'destructive'
        ? 'border-destructive/40 bg-destructive/5 text-destructive [&>svg]:text-destructive'
        : 'bg-card text-foreground',
      props.class,
    )"
  >
    <slot />
  </div>
</template>
