<script setup lang="ts">
import {
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
} from 'reka-ui'
import Button from './Button.vue'

const props = withDefaults(defineProps<{
  open: boolean
  title: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
}>(), {
  description: undefined,
  confirmLabel: 'Confirm',
  cancelLabel: 'Cancel',
  destructive: false,
})

const emit = defineEmits<{
  confirm: []
  cancel: []
}>()
</script>

<template>
  <AlertDialogRoot :open="props.open">
    <AlertDialogPortal>
      <AlertDialogOverlay class="fixed inset-0 z-50 bg-black/50 backdrop-blur-[1px]" />
      <AlertDialogContent
        class="fixed top-1/2 left-1/2 z-50 grid w-full max-w-md -translate-x-1/2 -translate-y-1/2 gap-4 rounded-xl border bg-card p-6 shadow-lg"
        @escape-key-down="emit('cancel')"
      >
        <div class="flex flex-col gap-2 text-left">
          <AlertDialogTitle class="text-lg font-semibold leading-snug">
            {{ props.title }}
          </AlertDialogTitle>
          <AlertDialogDescription
            :class="props.description ? 'text-sm text-muted-foreground' : 'sr-only'"
          >
            {{ props.description ?? 'Confirm or cancel this action.' }}
          </AlertDialogDescription>
        </div>

        <div class="flex justify-end gap-2">
          <Button variant="outline" @click="emit('cancel')">{{ props.cancelLabel }}</Button>
          <Button :variant="props.destructive ? 'destructive' : 'default'" autofocus @click="emit('confirm')">
            {{ props.confirmLabel }}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialogPortal>
  </AlertDialogRoot>
</template>
