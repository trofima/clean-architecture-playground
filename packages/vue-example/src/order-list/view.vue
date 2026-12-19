<script setup lang="ts">
import {AlertCircle, ChevronDown, RefreshCw} from 'lucide-vue-next'
import VueShell from '@/components/VueShell.vue'
import Alert from '@/components/ui/Alert.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import OrderListItem from './OrderListItem.vue'
import type {OrderListController, OrderListViewModel} from './presenter'

const props = defineProps<{
  viewModel: OrderListViewModel
  controller: OrderListController
}>()

const skeletonRows = [0, 1, 2, 3, 4]
</script>

<template>
  <VueShell badge="Clean Architecture" :total-count="props.viewModel.total">
    <main class="mx-auto max-w-5xl px-6 py-8 lg:px-10 lg:py-10">
      <header class="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span class="inline-block rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-800">
            Store Back Office
          </span>
          <h1 class="mt-2 text-3xl font-bold tracking-tight text-[#12211b]">Orders</h1>
          <p class="mt-1 text-sm text-muted-foreground">
            Manage orders and their payment and fulfillment status
          </p>
        </div>

        <Button variant="default" :disabled="props.viewModel.loading" @click="props.controller.refresh()">
          <RefreshCw :class="props.viewModel.loading ? 'animate-spin' : undefined" />
          {{ props.viewModel.loading ? 'Refreshing...' : 'Refresh' }}
        </Button>
      </header>

      <Card
        role="region"
        aria-label="Order list"
        class="overflow-hidden rounded-2xl border-emerald-950/10 shadow-[0_10px_30px_-14px_rgba(6,78,59,0.16)]"
      >
        <div v-if="props.viewModel.loading" class="h-1 w-full overflow-hidden bg-emerald-100">
          <div class="h-full w-1/3 animate-pulse bg-emerald-600" />
        </div>

        <div v-if="props.viewModel.error" class="p-6">
          <Alert variant="destructive">
            <AlertCircle />
            <div>
              <h5 class="font-semibold leading-none tracking-tight">Failed to load orders</h5>
              <div class="mt-1 text-sm opacity-90">
                {{ props.viewModel.error.message }}{{ props.viewModel.error.code ? ` (${props.viewModel.error.code})` : '' }}
              </div>
            </div>
          </Alert>
        </div>

        <div v-else class="relative w-full overflow-x-auto">
          <table class="w-full caption-bottom text-sm">
            <thead class="bg-emerald-50/70 [&_tr]:border-b [&_tr]:border-emerald-950/10">
              <tr>
                <th class="h-11 px-5 text-left align-middle text-xs font-semibold uppercase tracking-wider text-emerald-900/70">
                  User
                </th>
                <th class="h-11 px-5 text-left align-middle text-xs font-semibold uppercase tracking-wider text-emerald-900/70">
                  Created
                </th>
                <th class="h-11 px-5 text-left align-middle text-xs font-semibold uppercase tracking-wider text-emerald-900/70">
                  Sum
                </th>
                <th class="h-11 px-5 text-left align-middle text-xs font-semibold uppercase tracking-wider text-emerald-900/70">
                  Payment
                </th>
                <th class="h-11 px-5 text-left align-middle text-xs font-semibold uppercase tracking-wider text-emerald-900/70">
                  Fulfillment
                </th>
                <th class="h-11 w-16 px-5 text-right align-middle">
                  <span class="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody class="[&_tr:last-child]:border-0">
              <template v-if="props.viewModel.isFirstLoad">
                <tr v-for="index in skeletonRows" :key="index" aria-hidden="true" class="border-b border-emerald-950/5">
                  <td class="px-5 py-4">
                    <div class="flex items-center gap-3">
                      <Skeleton class="size-9 rounded-full" />
                      <div class="space-y-1.5">
                        <Skeleton class="h-4 w-32" />
                        <Skeleton class="h-3 w-16" />
                      </div>
                    </div>
                  </td>
                  <td class="px-5 py-4"><Skeleton class="h-4 w-28" /></td>
                  <td class="px-5 py-4"><Skeleton class="h-4 w-16" /></td>
                  <td class="px-5 py-4"><Skeleton class="h-6 w-20 rounded-full" /></td>
                  <td class="px-5 py-4"><Skeleton class="h-6 w-24 rounded-full" /></td>
                  <td class="px-5 py-4" />
                </tr>
              </template>
              <template v-else>
                <OrderListItem
                  v-for="order in props.viewModel.list"
                  :key="order.id"
                  :item-data="order"
                  :controller="props.controller"
                />
              </template>
            </tbody>
          </table>
        </div>

        <footer class="flex items-center justify-between gap-4 border-t border-emerald-950/8 bg-emerald-50/40 px-6 py-4 text-sm text-muted-foreground">
          <span class="rounded-full bg-white px-3 py-1 text-xs font-medium tabular-nums shadow-2xs ring-1 ring-emerald-950/8">
            Page {{ props.viewModel.currentPage }}/{{ props.viewModel.totalPages }}
          </span>
          <div class="flex items-center gap-3">
            <span class="text-xs font-medium tabular-nums">
              {{ props.viewModel.displayed }} of {{ props.viewModel.total }}
            </span>
            <Button v-if="props.viewModel.canLoadMore" variant="secondary" size="sm" @click="props.controller.loadMore()">
              Load more
              <ChevronDown />
            </Button>
            <span v-if="props.viewModel.isLoadingMore" role="status" class="text-xs font-medium text-emerald-700">
              Loading more...
            </span>
          </div>
        </footer>
      </Card>
    </main>
  </VueShell>
</template>
