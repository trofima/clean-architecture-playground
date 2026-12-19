<script setup lang="ts">
import {Package} from 'lucide-vue-next'
import vueLogo from '@/assets/vue-logo.svg'

const props = defineProps<{
  badge: string
  totalCount?: number
}>()
</script>

<template>
  <div class="min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
    <aside class="flex flex-col justify-between bg-[#0f241d] px-5 py-5 text-emerald-50 lg:sticky lg:top-0 lg:h-screen lg:py-7">
      <div>
        <div class="flex items-center gap-3">
          <div class="flex size-10 items-center justify-center rounded-xl bg-emerald-400/15 ring-1 ring-emerald-400/30">
            <img :src="vueLogo" alt="Vue logo" class="size-6" />
          </div>
          <div>
            <p class="text-sm font-bold tracking-tight text-white">Vue Studio</p>
            <p class="text-xs text-emerald-300/80">Order Workspace</p>
          </div>
        </div>

        <nav class="mt-6 hidden flex-col gap-1 lg:flex" aria-label="Workspace">
          <div class="flex items-center justify-between rounded-xl bg-emerald-400/15 px-3.5 py-2.5 text-sm font-medium text-white ring-1 ring-emerald-400/20">
            <span class="flex items-center gap-2.5">
              <Package class="size-4 text-emerald-300" />
              Orders
            </span>
            <span
              v-if="props.totalCount !== undefined"
              class="rounded-full bg-emerald-400/20 px-2 py-0.5 text-xs tabular-nums text-emerald-200"
            >
              {{ props.totalCount }}
            </span>
          </div>
        </nav>
      </div>

      <div class="mt-4 hidden rounded-xl border border-emerald-400/15 bg-white/5 p-3.5 lg:block">
        <p class="text-[11px] font-semibold uppercase tracking-wider text-emerald-300/80">Architecture</p>
        <p class="mt-1 text-xs font-medium text-emerald-50">{{ props.badge }}</p>
      </div>
    </aside>

    <div class="min-w-0">
      <slot />
    </div>
  </div>
</template>
