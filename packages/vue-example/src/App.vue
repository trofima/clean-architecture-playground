<script setup lang="ts">
import {provide} from 'vue'
import {RouterView} from 'vue-router'
import {Toaster} from 'vue-sonner'
import {APP_DEPENDENCIES, type AppDependencies} from '@/common/app-dependencies'
import ConfirmationHost from '@/common/ConfirmationHost.vue'

const props = defineProps<{dependencies: AppDependencies}>()

provide(APP_DEPENDENCIES, props.dependencies)
</script>

<template>
  <RouterView />
  <ConfirmationHost :notifier="props.dependencies.notifier" />
  <Toaster position="bottom-right" rich-colors close-button />
</template>
