<script setup lang="ts">
import {ref, watchEffect} from 'vue'
import Button from 'primevue/button'
import Message from 'primevue/message'
import ProgressBar from 'primevue/progressbar'
import ProgressSpinner from 'primevue/progressspinner'
import Skeleton from 'primevue/skeleton'
import {RefreshCw} from 'lucide-vue-next'
import VueShell from '@/components/VueShell.vue'
import OrderListItem from './OrderListItem.vue'
import type {OrderListController, OrderListViewModel} from './presenter'

const props = defineProps<{
  viewModel: OrderListViewModel
  controller: OrderListController
}>()

const skeletonRows = [0, 1, 2, 3, 4]
const loadMoreTrigger = ref<HTMLElement | null>(null)

watchEffect((onCleanup) => {
  const node = loadMoreTrigger.value
  if (!node || typeof IntersectionObserver === 'undefined') return
  const observer = new IntersectionObserver(
    ([entry]) => {
      if (!entry?.isIntersecting) return
      observer.disconnect()
      void props.controller.loadMore()
    },
    {rootMargin: '50px'},
  )
  observer.observe(node)
  onCleanup(() => observer.disconnect())
})
</script>

<template>
  <VueShell badge="Clean Architecture" :total-count="props.viewModel.total">
    <main class="page-container">
      <header class="page-header">
        <div>
          <span class="eyebrow">Store Back Office</span>
          <h1 class="page-title">Orders</h1>
          <p class="page-subtitle">Manage orders and their payment and fulfillment status</p>
        </div>

        <Button :disabled="props.viewModel.loading" @click="props.controller.refresh()">
          <template #icon>
            <RefreshCw :size="16" :class="{spin: props.viewModel.loading}" />
          </template>
          {{ props.viewModel.loading ? 'Refreshing...' : 'Refresh' }}
        </Button>
      </header>

      <section role="region" aria-label="Order list" class="orders-card">
        <ProgressBar
          v-if="props.viewModel.loading"
          mode="indeterminate"
          style="height: 3px; border-radius: 0;"
        />

        <div v-if="props.viewModel.error" class="alert-box">
          <Message severity="error">
            <div>
              <strong>Failed to load orders</strong>
              <div>
                {{ props.viewModel.error.message }}{{ props.viewModel.error.code ? ` (${props.viewModel.error.code})` : '' }}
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
              <template v-if="props.viewModel.isFirstLoad">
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

        <footer class="table-footer">
          <span class="page-pill tabular-nums">
            Page {{ props.viewModel.currentPage }}/{{ props.viewModel.totalPages }}
          </span>
          <div class="footer-right">
            <span class="tabular-nums">
              {{ props.viewModel.displayed }} of {{ props.viewModel.total }}
            </span>
            <span v-if="props.viewModel.isLoadingMore" role="status" class="loading-more">
              <ProgressSpinner style="width: 14px; height: 14px;" stroke-width="6" />
              Loading more...
            </span>
          </div>
        </footer>
      </section>
      <div v-if="props.viewModel.canLoadMore" ref="loadMoreTrigger" aria-hidden="true" style="height: 1px;" />
    </main>
  </VueShell>
</template>
