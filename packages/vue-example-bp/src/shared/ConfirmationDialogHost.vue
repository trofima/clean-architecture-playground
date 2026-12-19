<script setup lang="ts">
import Button from 'primevue/button'
import Dialog from 'primevue/dialog'
import {useUiStore} from './ui.store'

const uiStore = useUiStore()
</script>

<template>
  <Dialog
    v-if="uiStore.pending"
    visible
    modal
    :closable="false"
    :draggable="false"
    :style="{width: '26rem', maxWidth: '92vw'}"
    @update:visible="(next) => { if (!next) uiStore.answer(false) }"
  >
    <div role="alertdialog" :aria-label="uiStore.pending.title">
      <p style="margin: 0 0 0.5rem; font-weight: 600; font-size: 1rem;">
        {{ uiStore.pending.title }}
      </p>
      <p style="margin: 0 0 1.25rem; font-size: 0.875rem; color: #52655d;">
        {{ uiStore.pending.message }}
      </p>
      <div style="display: flex; justify-content: flex-end; gap: 0.5rem;">
        <Button label="Cancel" severity="secondary" outlined @click="uiStore.answer(false)" />
        <Button
          :label="uiStore.pending.confirmLabel"
          :severity="uiStore.pending.tone === 'danger' ? 'danger' : undefined"
          autofocus
          @click="uiStore.answer(true)"
        />
      </div>
    </div>
  </Dialog>
</template>
