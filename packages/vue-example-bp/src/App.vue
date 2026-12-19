<script setup lang="ts">
import {RouterView} from 'vue-router'
import Toast from 'primevue/toast'
import ConfirmationDialogHost from '@/shared/ConfirmationDialogHost.vue'
</script>

<template>
  <RouterView />
  <ConfirmationDialogHost />
  <Toast position="bottom-right" />
</template>
