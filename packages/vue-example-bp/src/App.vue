<script setup lang="ts">
import {RouterView} from 'vue-router'
import {Toaster} from 'vue-sonner'
import ConfirmationDialogHost from '@/shared/ConfirmationDialogHost.vue'
</script>

<template>
  <RouterView />
  <ConfirmationDialogHost />
  <Toaster position="bottom-right" rich-colors close-button />
</template>
