<script setup lang="ts">
import {computed} from 'vue'
import {useRouter} from 'vue-router'
import {useTitle} from '@vueuse/core'
import {AlertCircle, ChevronDown, Loader2, RefreshCw, Trash2} from 'lucide-vue-next'
import VueShell from '@/components/VueShell.vue'
import Alert from '@/components/ui/Alert.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import Skeleton from '@/components/ui/Skeleton.vue'
import {formatCurrency, formatDate} from '@/shared/formatters'
import {notifyError} from '@/shared/notifications'
import {useUiStore} from '@/shared/ui.store'
import type {OrderSummary} from '../data-access/order'
import {toApiError} from '../data-access/orders-api'
import {PAGE_SIZE, useOrdersListQuery, useRemoveOrderMutation} from '../data-access/queries'
import StatusBadge from '../ui/StatusBadge.vue'

useTitle('Orders — Vue Example BP')

const router = useRouter()
const uiStore = useUiStore()
const query = useOrdersListQuery()
const removeOrder = useRemoveOrderMutation()

const skeletonRows = [0, 1, 2, 3, 4]

const orders = computed(() => query.data.value?.pages.flatMap((page) => page.list) ?? [])
const total = computed(() => query.data.value?.pages.at(-1)?.total ?? 0)
const isFirstLoad = computed(() => query.isPending.value && orders.value.length === 0)
const isLoading = computed(() => query.isFetching.value)
const isLoadingMore = computed(() => query.isFetchingNextPage.value)
const canLoadMore = computed(() => Boolean(query.hasNextPage.value) && !isLoading.value && !query.isError.value)
const currentPage = computed(() => (orders.value.length ? Math.ceil(orders.value.length / PAGE_SIZE) : 0))
const totalPages = computed(() => (total.value ? Math.ceil(total.value / PAGE_SIZE) : 0))
const loadError = computed(() =>
  query.isError.value && orders.value.length === 0 ? toApiError(query.error.value) : undefined,
)

const handleRefresh = async () => {
  const result = await query.refetch()
  if (result.isError && orders.value.length > 0) notifyError(toApiError(result.error).message)
}

const handleLoadMore = async () => {
  const result = await query.fetchNextPage()
  if (result.isError && orders.value.length > 0) notifyError(toApiError(result.error).message)
}

const openOrder = (order: OrderSummary) => {
  if (uiStore.isRemoving(order.id)) return
  void router.push({name: 'order', params: {id: order.id}, state: {inApp: true}})
}

const handleRowKeyDown = (order: OrderSummary, event: KeyboardEvent) => {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    openOrder(order)
  }
}

const handleRemove = async (order: OrderSummary, event: MouseEvent) => {
  event.stopPropagation()
  if (uiStore.isRemoving(order.id)) return
  const confirmed = await uiStore.ask({
    title: 'Remove order?',
    message: `Are you sure you want to remove order #${order.id}?`,
    confirmLabel: 'Remove',
    tone: 'danger',
  })
  if (!confirmed) return
  removeOrder.mutate(order.id)
}
</script>

<template>
  <VueShell badge="Vue 3 Best Practices" :total-count="total">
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

        <Button variant="default" :disabled="isLoading" @click="handleRefresh">
          <RefreshCw :class="isLoading ? 'animate-spin' : undefined" />
          {{ isLoading ? 'Refreshing...' : 'Refresh' }}
        </Button>
      </header>

      <Card
        role="region"
        aria-label="Order list"
        class="overflow-hidden rounded-2xl border-emerald-950/10 shadow-[0_10px_30px_-14px_rgba(6,78,59,0.16)]"
      >
        <div v-if="isLoading" class="h-1 w-full overflow-hidden bg-emerald-100">
          <div class="h-full w-1/3 animate-pulse bg-emerald-600" />
        </div>

        <div v-if="loadError" class="p-6">
          <Alert variant="destructive">
            <AlertCircle />
            <div>
              <h5 class="font-semibold leading-none tracking-tight">Failed to load orders</h5>
              <div class="mt-1 text-sm opacity-90">
                {{ loadError.message }}{{ loadError.code ? ` (${loadError.code})` : '' }}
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
              <template v-if="isFirstLoad">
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
                <tr
                  v-for="order in orders"
                  :key="order.id"
                  tabindex="0"
                  :aria-busy="uiStore.isRemoving(order.id) || undefined"
                  :class="[
                    'border-b border-emerald-950/6 transition-colors hover:bg-emerald-50/55 focus-visible:bg-emerald-50/80 focus-visible:outline-none',
                    uiStore.isRemoving(order.id) ? 'cursor-default opacity-60' : 'cursor-pointer',
                  ]"
                  @click="openOrder(order)"
                  @keydown="(event) => handleRowKeyDown(order, event)"
                >
                  <td class="px-5 py-4 align-middle">
                    <div class="flex items-center gap-3">
                      <span
                        aria-hidden="true"
                        class="flex size-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-xs font-bold text-white shadow-xs"
                      >
                        {{ order.userName?.charAt(0).toUpperCase() || '?' }}
                      </span>
                      <div>
                        <p class="font-semibold text-foreground">{{ order.userName ?? '' }}</p>
                        <p class="text-xs text-muted-foreground">Order #{{ order.id }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="px-5 py-4 align-middle tabular-nums text-muted-foreground">
                    {{ formatDate(order.createdDate) }}
                  </td>
                  <td class="px-5 py-4 align-middle font-semibold tabular-nums text-emerald-950">
                    {{ formatCurrency(order.sum) }}
                  </td>
                  <td class="px-5 py-4 align-middle"><StatusBadge :status="order.paymentStatus" /></td>
                  <td class="px-5 py-4 align-middle"><StatusBadge :status="order.fulfillmentStatus" /></td>
                  <td class="px-5 py-4 text-right align-middle">
                    <Loader2
                      v-if="uiStore.isRemoving(order.id)"
                      role="progressbar"
                      aria-label="Removing order"
                      class="ml-auto size-4 animate-spin text-emerald-600"
                    />
                    <Button
                      v-else
                      variant="ghost"
                      size="icon"
                      aria-label="Delete order"
                      class="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      @click="(event: MouseEvent) => handleRemove(order, event)"
                    >
                      <Trash2 class="size-4" />
                    </Button>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>

        <footer class="flex items-center justify-between gap-4 border-t border-emerald-950/8 bg-emerald-50/40 px-6 py-4 text-sm text-muted-foreground">
          <span class="rounded-full bg-white px-3 py-1 text-xs font-medium tabular-nums shadow-2xs ring-1 ring-emerald-950/8">
            Page {{ currentPage }}/{{ totalPages }}
          </span>
          <div class="flex items-center gap-3">
            <span class="text-xs font-medium tabular-nums">{{ orders.length }} of {{ total }}</span>
            <Button v-if="canLoadMore" variant="secondary" size="sm" @click="handleLoadMore">
              Load more
              <ChevronDown />
            </Button>
            <span v-if="isLoadingMore" role="status" class="text-xs font-medium text-emerald-700">
              Loading more...
            </span>
          </div>
        </footer>
      </Card>
    </main>
  </VueShell>
</template>
