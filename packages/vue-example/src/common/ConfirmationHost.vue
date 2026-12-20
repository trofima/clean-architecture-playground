<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import type {VuePrompter} from '@/dependencies/prompter'

const props = defineProps<{prompter: VuePrompter}>()
</script>

<template>
  <Dialog
    v-if="props.prompter.pending.value"
    visible
    modal
    :closable="false"
    :draggable="false"
    :style="{width: '26rem', maxWidth: '92vw'}"
    @update:visible="(next) => { if (!next) props.prompter.pending.value?.resolve(false) }"
  >
    <div role="alertdialog" :aria-label="props.prompter.pending.value.message">
      <p style="margin: 0 0 1.25rem; font-weight: 600; font-size: 1rem;">
        {{ props.prompter.pending.value.message }}
      </p>
      <div style="display: flex; justify-content: flex-end; gap: 0.5rem;">
        <Button
          label="Cancel"
          severity="secondary"
          outlined
          @click="props.prompter.pending.value.resolve(false)"
        />
        <Button
          label="Confirm"
          :severity="props.prompter.pending.value.type === 'danger' ? 'danger' : undefined"
          autofocus
          @click="props.prompter.pending.value.resolve(true)"
        />
      </div>
    </div>
  </Dialog>
</template>
