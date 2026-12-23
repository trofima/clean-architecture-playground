<script setup lang="ts">
import {RouterView} from 'vue-router'
import Toast from 'primevue/toast'
import ConfirmationDialogHost from '@/shared/ConfirmationDialogHost.vue'
</script>

<template>
  <RouterView v-slot="{Component, route}">
    <KeepAlive include="OrderListPage">
      <component :is="Component" :key="route.params.id" />
    </KeepAlive>
  </RouterView>
  <ConfirmationDialogHost />
  <Toast position="bottom-right" />
</template>
