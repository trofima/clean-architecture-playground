<script setup lang="ts">
import {provide} from 'vue'
import {RouterView} from 'vue-router'
import Toast from 'primevue/toast'
import {APP_DEPENDENCIES, type AppDependencies} from '@/common/app-dependencies'
import ConfirmationHost from '@/common/ConfirmationHost.vue'

const props = defineProps<{dependencies: AppDependencies}>()

provide(APP_DEPENDENCIES, props.dependencies)
</script>

<template>
  <RouterView v-slot="{Component}">
    <KeepAlive include="OrderList">
      <component :is="Component" />
    </KeepAlive>
  </RouterView>
  <ConfirmationHost :prompter="props.dependencies.prompter" />
  <Toast position="bottom-right" />
</template>
