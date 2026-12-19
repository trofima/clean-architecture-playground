<script setup lang="ts">
import {computed, ref, watchEffect} from 'vue'
import {useRouter} from 'vue-router'
import {useTitle} from '@vueuse/core'
import Avatar from 'primevue/avatar'
import Button from 'primevue/button'
import Message from 'primevue/message'
import ProgressBar from 'primevue/progressbar'
import ProgressSpinner from 'primevue/progressspinner'
import Skeleton from 'primevue/skeleton'
import Tag from 'primevue/tag'
import {CheckCircle2, Clock, RefreshCw, Trash2} from 'lucide-vue-next'
import VueShell from '@/components/VueShell.vue'
import {formatCurrency, formatDate} from '@/shared/formatters'
import {notifyError} from '@/shared/notifications'
import {useUiStore} from '@/shared/ui.store'
import type {OrderSummary} from '../data-access/order'
import {toApiError} from '../data-access/orders-api'
import {PAGE_SIZE, useOrdersListQuery, useRemoveOrderMutation} from '../data-access/queries'

useTitle('Orders — Vue Example BP')

const router = useRouter()
const uiStore = useUiStore()
const query = useOrdersListQuery()
const removeOrder = useRemoveOrderMutation()

const skeletonRows = [0, 1, 2, 3, 4]
const isPositiveStatus = (status: string) => status === 'paid' || status === 'fulfilled'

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

const loadMoreTrigger = ref<HTMLElement | null>(null)

watchEffect((onCleanup) => {
  const node = loadMoreTrigger.value
  if (!node || typeof IntersectionObserver === 'undefined') return
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return
      observer.disconnect()
      void handleLoadMore()
    },
    {rootMargin: '50px'},
  )
  observer.observe(node)
  onCleanup(() => observer.disconnect())
})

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
    <main class="page-container">
      <header class="page-header">
        <div>
          <span class="eyebrow">Store Back Office</span>
          <h1 class="page-title">Orders</h1>
          <p class="page-subtitle">Manage orders and their payment and fulfillment status</p>
        </div>

        <Button :disabled="isLoading" @click="handleRefresh">
          <template #icon>
            <RefreshCw :size="16" :class="{spin: isLoading}" />
          </template>
          {{ isLoading ? 'Refreshing...' : 'Refresh' }}
        </Button>
      </header>

      <section role="region" aria-label="Order list" class="orders-card">
        <ProgressBar
          v-if="isLoading"
          mode="indeterminate"
          style="height: 3px; border-radius: 0;"
        />

        <div v-if="loadError" class="alert-box">
          <Message severity="error">
            <div>
              <strong>Failed to load orders</strong>
              <div>
                {{ loadError.message }}{{ loadError.code ? ` (${loadError.code})` : '' }}
              </div>
            </div>
          </Message>
        </div>

        <div v-else class="table-scroll">
          <table class="orders-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Created</th>
                <th>Sum</th>
                <th>Payment</th>
                <th>Fulfillment</th>
                <th class="actions-cell">
                  <span class="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              <template v-if="isFirstLoad">
                <tr v-for="index in skeletonRows" :key="index" aria-hidden="true">
                  <td>
                    <div class="user-cell">
                      <Skeleton shape="circle" size="2.25rem" />
                      <div style="display: flex; flex-direction: column; gap: 0.4rem;">
                        <Skeleton width="8rem" height="0.9rem" />
                        <Skeleton width="4rem" height="0.75rem" />
                      </div>
                    </div>
                  </td>
                  <td><Skeleton width="7rem" height="0.9rem" /></td>
                  <td><Skeleton width="4rem" height="0.9rem" /></td>
                  <td><Skeleton width="5rem" height="1.5rem" border-radius="9999px" /></td>
                  <td><Skeleton width="6rem" height="1.5rem" border-radius="9999px" /></td>
                  <td />
                </tr>
              </template>
              <template v-else>
                <tr
                  v-for="order in orders"
                  :key="order.id"
                  tabindex="0"
                  :aria-busy="uiStore.isRemoving(order.id) || undefined"
                  :class="['order-row', {'order-row--updating': uiStore.isRemoving(order.id)}]"
                  @click="openOrder(order)"
                  @keydown="(event) => handleRowKeyDown(order, event)"
                >
                  <td>
                    <div class="user-cell">
                      <Avatar
                        :label="order.userName?.charAt(0).toUpperCase() || '?'"
                        shape="circle"
                        aria-hidden="true"
                        style="background: linear-gradient(135deg, #10b981, #0d9488); color: #ffffff; font-weight: 700;"
                      />
                      <div>
                        <p class="user-name">{{ order.userName ?? '' }}</p>
                        <p class="user-order-id">Order #{{ order.id }}</p>
                      </div>
                    </div>
                  </td>
                  <td class="muted-cell tabular-nums">{{ formatDate(order.createdDate) }}</td>
                  <td class="sum-cell tabular-nums">{{ formatCurrency(order.sum) }}</td>
                  <td>
                    <Tag
                      :severity="isPositiveStatus(order.paymentStatus) ? 'success' : 'warn'"
                      rounded
                      class="status-tag"
                    >
                      <template #icon>
                        <CheckCircle2 v-if="isPositiveStatus(order.paymentStatus)" :size="14" aria-hidden="true" />
                        <Clock v-else :size="14" aria-hidden="true" />
                      </template>
                      {{ order.paymentStatus }}
                    </Tag>
                  </td>
                  <td>
                    <Tag
                      :severity="isPositiveStatus(order.fulfillmentStatus) ? 'success' : 'warn'"
                      rounded
                      class="status-tag"
                    >
                      <template #icon>
                        <CheckCircle2 v-if="isPositiveStatus(order.fulfillmentStatus)" :size="14" aria-hidden="true" />
                        <Clock v-else :size="14" aria-hidden="true" />
                      </template>
                      {{ order.fulfillmentStatus }}
                    </Tag>
                  </td>
                  <td class="actions-cell">
                    <ProgressSpinner
                      v-if="uiStore.isRemoving(order.id)"
                      role="progressbar"
                      aria-label="Removing order"
                      style="width: 18px; height: 18px;"
                      stroke-width="6"
                    />
                    <Button
                      v-else
                      text
                      rounded
                      severity="danger"
                      aria-label="Delete order"
                      @click="(event: MouseEvent) => handleRemove(order, event)"
                    >
                      <template #icon>
                        <Trash2 :size="16" />
                      </template>
                    </Button>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>

        <footer class="table-footer">
          <span class="page-pill tabular-nums">Page {{ currentPage }}/{{ totalPages }}</span>
          <div class="footer-right">
            <span class="tabular-nums">{{ orders.length }} of {{ total }}</span>
            <span v-if="isLoadingMore" role="status" class="loading-more">
              <ProgressSpinner style="width: 14px; height: 14px;" stroke-width="6" />
              Loading more...
            </span>
          </div>
        </footer>
      </section>
      <div v-if="canLoadMore" ref="loadMoreTrigger" aria-hidden="true" style="height: 1px;" />
    </main>
  </VueShell>
</template>
