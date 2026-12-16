<script setup>
import vueLogo from '../assets/vue-logo.svg'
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
  <main class="page">
    <header class="brand-header">
      <div class="brand-title">
        <img :src="vueLogo" alt="Vue logo" class="brand-logo" />
        <div>
          <h1>Vue Example</h1>
          <p class="subtitle">Clean Architecture Playground</p>
        </div>
      </div>

      <button
        type="button"
        class="btn-primary"
        :disabled="viewModel.loading"
        @click="controller.refresh"
      >
        {{ viewModel.loading ? 'Refreshing...' : 'Refresh orders' }}
      </button>
    </header>

    <section class="orders-card" aria-label="Order list">
      <div class="toolbar">
        <h2>Order List</h2>
        <span class="count-pill">
          Total orders: <strong>{{ viewModel.total }}</strong>
        </span>
      </div>

      <div class="table-head" aria-hidden="true">
        <span>User Name</span>
        <span>Created Date</span>
        <span>Sum</span>
        <span>Payment</span>
        <span>Fulfillment</span>
        <span></span>
      </div>

      <div v-if="viewModel.error" class="error-banner" role="alert">
        <strong>Failed to load orders</strong>
        <p>
          {{ viewModel.error.message }}{{ viewModel.error.code ? ` (${viewModel.error.code})` : '' }}
        </p>
      </div>
      <ul v-else class="order-list">
        <OrderListItem
          v-for="order in viewModel.list"
          :key="order.id"
          :item-data="order"
          :is-skeleton="viewModel.isSkeleton"
          :controller="controller"
        />
      </ul>
    </section>

    <div v-if="viewModel.canLoadMore" class="load-more">
      <button
        type="button"
        class="btn-secondary"
        @click="controller.loadMore"
      >
        Load more
      </button>
    </div>

    <p v-if="viewModel.isLoadingMore" class="loading-more" role="status">Loading more orders...</p>
  </main>
</template>

<style scoped>
.page {
  max-width: 1040px;
  margin: 0 auto;
  padding: 2.25rem 1.5rem 3.5rem;
  animation: fadeIn 0.16s ease;
}

.brand-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1.75rem;
}

.brand-title {
  display: flex;
  align-items: center;
  gap: 0.9rem;
}

.brand-logo {
  width: 44px;
  height: 38px;
  flex-shrink: 0;
}

h1 {
  margin: 0;
  font-size: 1.75rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  line-height: 1.15;
}

.subtitle {
  margin: 0.2rem 0 0;
  font-size: 0.875rem;
  color: var(--vue-slate);
}

.orders-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.15rem 1.25rem;
  border-bottom: 1px solid var(--border-subtle);
}

h2 {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text-primary);
}

.count-pill {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.3rem 0.75rem;
  border-radius: 999px;
  background: var(--vue-green-soft);
  border: 1px solid var(--vue-green-border);
  color: var(--vue-green-dark);
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;
}

.table-head {
  display: grid;
  grid-template-columns: 2.2fr 1.8fr 1.1fr 1.3fr 1.3fr 52px;
  gap: 1rem;
  padding: 0.7rem 1.25rem;
  background: var(--bg-subtle);
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--vue-slate);
}

.order-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.error-banner {
  margin: 1.25rem;
  padding: 1rem 1.15rem;
  border-radius: var(--radius-md);
  background: var(--status-error-bg);
  border: 1px solid var(--status-error-border);
  color: var(--status-error-text);
  animation: fadeIn 0.15s ease;
}

.error-banner p {
  margin: 0.35rem 0 0;
  font-size: 0.9rem;
}

.load-more {
  display: flex;
  justify-content: center;
  margin-top: 1.5rem;
  animation: fadeIn 0.15s ease;
}

.loading-more {
  margin: 1.5rem 0 0;
  text-align: center;
  font-size: 0.9rem;
  color: var(--vue-slate);
  animation: fadeIn 0.15s ease;
}

.btn-primary,
.btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.65rem 1.2rem;
  border-radius: var(--radius-md);
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.1s ease;
}

.btn-primary {
  border: 1px solid var(--vue-green-dark);
  background: var(--vue-green-dark);
  color: #ffffff;
}

.btn-primary:hover:not(:disabled) {
  background: var(--vue-green-hover);
  border-color: var(--vue-green-hover);
}

.btn-secondary {
  border: 1px solid var(--vue-green-border);
  background: var(--bg-surface);
  color: var(--vue-green-dark);
}

.btn-secondary:hover:not(:disabled) {
  background: var(--vue-green-soft);
  border-color: var(--vue-green);
}

.btn-primary:active:not(:disabled),
.btn-secondary:active:not(:disabled) {
  transform: translateY(1px);
}

.btn-primary:disabled,
.btn-secondary:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
</style>
