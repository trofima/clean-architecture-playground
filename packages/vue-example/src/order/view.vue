<script setup>
import vueLogo from '../assets/vue-logo.svg'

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
          <p class="subtitle">Order Details</p>
        </div>
      </div>

      <div class="header-actions">
        <button
          id="back"
          type="button"
          class="btn-secondary"
          :disabled="viewModel.backButton.disabled"
          @click="controller.close"
        >
          ← {{ viewModel.backButton.label }}
        </button>
        <button
          id="save"
          type="button"
          class="btn-primary"
          :disabled="viewModel.saveButton.disabled"
          @click="controller.save"
        >
          {{ viewModel.saveButton.label }}
        </button>
      </div>
    </header>

    <section class="order-card">
      <div v-if="viewModel.state === 'content'" id="order-data" class="fade-in">
        <div class="card-header">
          <h2>
            Order <span id="order-id" class="order-number">#{{ viewModel.data.id }}</span>
          </h2>
          <span class="sum-pill">${{ viewModel.data.sum }}</span>
        </div>

        <div class="order-parameters">
          <div class="field">
            <label for="user-name">User Name</label>
            <input id="user-name" :value="viewModel.data.user" disabled />
          </div>

          <div class="field">
            <label for="sum">Sum</label>
            <input id="sum" :value="`$${viewModel.data.sum}`" class="tabular" disabled />
          </div>

          <div class="field">
            <label for="created-date">Created Date</label>
            <input id="created-date" :value="viewModel.data.createdDate" class="tabular" disabled />
          </div>

          <div class="field">
            <label for="updated-date">Updated Date</label>
            <input id="updated-date" :value="viewModel.data.updatedDate" class="tabular" disabled />
          </div>

          <div class="field">
            <label for="payment-status">Payment Status</label>
            <select
              id="payment-status"
              name="paymentStatus"
              :value="viewModel.data.paymentStatus"
              :disabled="viewModel.disabled"
              :class="{invalid: Boolean(viewModel.fieldErrors.paymentStatus)}"
              @change="controller.change"
            >
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
            </select>
            <p v-if="viewModel.fieldErrors.paymentStatus" class="field-error">
              {{ viewModel.fieldErrors.paymentStatus.message }}
            </p>
          </div>

          <div class="field">
            <label for="fulfillment-status">Fulfillment Status</label>
            <select
              id="fulfillment-status"
              name="fulfillmentStatus"
              :value="viewModel.data.fulfillmentStatus"
              :disabled="viewModel.disabled"
              :class="{invalid: Boolean(viewModel.fieldErrors.fulfillmentStatus)}"
              @change="controller.change"
            >
              <option value="pending">Pending</option>
              <option value="fulfilled">Fulfilled</option>
            </select>
            <p v-if="viewModel.fieldErrors.fulfillmentStatus" class="field-error">
              {{ viewModel.fieldErrors.fulfillmentStatus.message }}
            </p>
          </div>

          <div class="field span-full">
            <label for="shipping-address">Shipping Address</label>
            <input
              id="shipping-address"
              name="shippingAddress"
              type="text"
              :value="viewModel.data.shippingAddress"
              :disabled="viewModel.disabled"
              :class="{invalid: Boolean(viewModel.fieldErrors.shippingAddress)}"
              @input="controller.change"
            />
            <p v-if="viewModel.fieldErrors.shippingAddress" class="field-error">
              {{ viewModel.fieldErrors.shippingAddress.message }}
            </p>
          </div>

          <div class="field span-full">
            <label for="billing-address">Billing Address</label>
            <input id="billing-address" type="text" :value="viewModel.data.billingAddress" disabled />
          </div>
        </div>
      </div>

      <div v-else-if="viewModel.state === 'error'" class="error-state" role="alert">
        <strong>{{ viewModel.error.title }}</strong>
        <p>{{ viewModel.error.description }}</p>
      </div>

      <div v-else class="loading-state" role="status">
        <span class="spinner" aria-hidden="true"></span>
        <p>Loading order...</p>
      </div>
    </section>
  </main>
</template>

<style scoped>
.page {
  max-width: 760px;
  margin: 0 auto;
  padding: 2.25rem 1.5rem 3.5rem;
  animation: fadeIn 0.16s ease;
}

.fade-in {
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
  gap: 0.85rem;
}

.brand-logo {
  width: 40px;
  height: 35px;
  flex-shrink: 0;
}

h1 {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--text-primary);
  line-height: 1.15;
}

.subtitle {
  margin: 0.2rem 0 0;
  font-size: 0.85rem;
  color: var(--vue-slate);
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 0.65rem;
}

.order-card {
  background: var(--bg-surface);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  overflow: hidden;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.2rem 1.5rem;
  border-bottom: 1px solid var(--border-subtle);
  background: var(--bg-subtle);
}

h2 {
  margin: 0;
  font-size: 1.15rem;
  font-weight: 600;
  color: var(--text-primary);
}

.order-number {
  color: var(--vue-green-dark);
  font-variant-numeric: tabular-nums;
}

.sum-pill {
  padding: 0.3rem 0.75rem;
  border-radius: 999px;
  background: var(--vue-green-soft);
  border: 1px solid var(--vue-green-border);
  color: var(--vue-green-dark);
  font-size: 0.9rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.order-parameters {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.15rem 1.25rem;
  padding: 1.5rem;
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.span-full {
  grid-column: 1 / -1;
}

label {
  font-size: 0.8rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--vue-slate);
}

input,
select {
  width: 100%;
  padding: 0.6rem 0.8rem;
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-sm);
  font-size: 0.9375rem;
  color: var(--text-primary);
  background: var(--bg-surface);
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

input:hover:not(:disabled),
select:hover:not(:disabled) {
  border-color: var(--vue-green);
}

input:disabled,
select:disabled {
  background: var(--bg-subtle);
  border-color: var(--border-subtle);
  color: var(--text-secondary);
  cursor: default;
}

.tabular {
  font-variant-numeric: tabular-nums;
}

.invalid {
  border-color: var(--status-error-text);
  background: var(--status-error-bg);
}

.field-error {
  margin: 0;
  font-size: 0.82rem;
  font-weight: 500;
  color: var(--status-error-text);
  animation: slideDown 0.14s ease;
}

.loading-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.9rem;
  padding: 4.5rem 1.5rem;
  color: var(--vue-slate);
  animation: fadeIn 0.12s ease;
}

.loading-state p {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 500;
}

.spinner {
  width: 34px;
  height: 34px;
  border: 3px solid var(--vue-green-soft);
  border-top-color: var(--vue-green);
  border-radius: 50%;
  animation: spin 0.75s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.error-state {
  margin: 1.5rem;
  padding: 1.25rem;
  border-radius: var(--radius-md);
  background: var(--status-error-bg);
  border: 1px solid var(--status-error-border);
  color: var(--status-error-text);
  animation: fadeIn 0.15s ease;
}

.error-state p {
  margin: 0.4rem 0 0;
  font-size: 0.92rem;
}

.btn-primary,
.btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.6rem 1.15rem;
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
  border: 1px solid var(--border-strong);
  background: var(--bg-surface);
  color: var(--text-primary);
}

.btn-secondary:hover:not(:disabled) {
  border-color: var(--vue-green);
  color: var(--vue-green-dark);
  background: var(--vue-green-soft);
}

.btn-primary:active:not(:disabled),
.btn-secondary:active:not(:disabled) {
  transform: translateY(1px);
}

.btn-primary:disabled,
.btn-secondary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

@media (max-width: 600px) {
  .order-parameters {
    grid-template-columns: 1fr;
  }
}
</style>
