<script setup>
import {vOnVisible} from '../common/on-visible.js'
import OrderListItem from './OrderListItem.vue'

defineProps({
  viewModel: {
    type: Object,
    required: true,
  },
  controller: {
    type: Object,
    required: true,
  },
})
</script>

<template>
  <div class="order-list-page">
    <h1>Vue Example</h1>
    <div class="order-page-header">
      <h2>Order List</h2>
      <button
        type="button"
        class="refresh-order-button"
        :disabled="viewModel.loading"
        @click="controller.refresh"
      >
        {{ viewModel.loading ? 'Refreshing...' : 'Refresh orders' }}
      </button>
    </div>

    <p>Total orders: <span>{{ viewModel.total }}</span></p>

    <div class="head-of-list grid-line">
      <div><p>User Name</p></div>
      <div class="create-date"><p>Created Date</p></div>
      <div class="sum"><p>Sum</p></div>
      <div class="payment-status"><p>Payment</p></div>
      <div class="fulfillment-status"><p>Fulfillment</p></div>
    </div>

    <ul class="order-list">
      <div v-if="viewModel.error" role="alert">
        <strong>Failed to load orders</strong>
        <p>
          {{ viewModel.error.message }}{{ viewModel.error.code ? ` (${viewModel.error.code})` : '' }}
        </p>
      </div>
      <template v-else>
        <OrderListItem
          v-for="order in viewModel.list"
          :key="order.id"
          :item-data="order"
          :is-skeleton="viewModel.isSkeleton"
          :controller="controller"
        />
      </template>
    </ul>

    <!-- Re-created after every page load, so it loads the next page as long as it stays in view -->
    <div
      v-if="viewModel.canLoadMore"
      v-on-visible="controller.loadMore"
      class="load-more-trigger"
      aria-hidden="true"
    ></div>

    <p v-if="viewModel.isLoadingMore" role="status">Loading more orders...</p>
  </div>
</template>

<style scoped>
.order-list-page {
  --baseline: 15px;
  --option-transition-time: 0.3s;
  width: 100%;
  padding: var(--baseline) calc(var(--baseline) * 3);
  box-sizing: border-box;
  font-family: Arial, Helvetica, sans-serif;
}

.order-page-header {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: calc(var(--baseline) * 2);
}

.refresh-order-button {
  padding: var(--baseline);
  border-radius: calc(var(--baseline) / 2);
  font-size: var(--baseline);
  font-weight: 600;
}

.order-list {
  width: 100%;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: var(--baseline);
  list-style: none;
}

.head-of-list,
.order-list :deep(.grid-line) {
  padding: calc(var(--baseline) / 3) var(--baseline);
  display: grid;
  grid-template-columns: repeat(2, 3fr) 2fr repeat(2, 3fr) 1fr;
  gap: var(--baseline);
  align-items: center;
}

.head-of-list p {
  opacity: 0.5;
  margin: 0;
  font-weight: 600;
}

.order-list :deep(.order-item) {
  cursor: pointer;
  transition: background-color var(--option-transition-time) ease;
}

.order-list :deep(.order-item:hover) {
  background-color: rgba(0, 0, 0, 0.08);
}

.order-list :deep(.order-item.updating) {
  background-color: rgba(0, 0, 0, 0.16);
}

.order-list :deep(.order-item p) {
  margin: 0;
  font-weight: 600;
}

.order-list :deep(.delete-button) {
  display: flex;
  justify-content: flex-end;
}

.order-list :deep(.delete-button button) {
  background: transparent;
  border: none;
  cursor: pointer;
}

.order-list :deep(.delete-button img) {
  height: calc(var(--baseline) * 1.5);
}

.load-more-trigger {
  height: 1px;
}
</style>
