<script setup>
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
  <div class="order-page">
    <header>
      <button
        id="back"
        type="button"
        :disabled="viewModel.backButton.disabled"
        @click="controller.close"
      >
        {{ viewModel.backButton.label }}
      </button>
      <button
        id="save"
        type="button"
        :disabled="viewModel.saveButton.disabled"
        @click="controller.save"
      >
        {{ viewModel.saveButton.label }}
      </button>
    </header>

    <div v-if="viewModel.state === 'content'" id="order-data">
      <div class="title">
        Order <span id="order-id">#{{ viewModel.data.id }}</span>
      </div>
      <div class="order-parameters">
        <div>
          <label for="user-name">User Name</label>
          <input id="user-name" :value="viewModel.data.user" disabled />
        </div>
        <div>
          <label for="sum">Sum</label>
          <input id="sum" :value="`$${viewModel.data.sum}`" disabled />
        </div>
        <div>
          <label for="created-date">Created Date</label>
          <input id="created-date" :value="viewModel.data.createdDate" disabled />
        </div>
        <div>
          <label for="updated-date">Updated Date</label>
          <input id="updated-date" :value="viewModel.data.updatedDate" disabled />
        </div>
        <div>
          <label for="payment-status">Payment Status</label>
          <select
            id="payment-status"
            name="paymentStatus"
            :value="viewModel.data.paymentStatus"
            :disabled="viewModel.disabled"
            @change="controller.change"
          >
            <option value="unpaid">Unpaid</option>
            <option value="paid">Paid</option>
          </select>
          <p v-if="viewModel.fieldErrors.paymentStatus" class="field-error">
            {{ viewModel.fieldErrors.paymentStatus.message }}
          </p>
        </div>
        <div>
          <label for="fulfillment-status">Fulfillment Status</label>
          <select
            id="fulfillment-status"
            name="fulfillmentStatus"
            :value="viewModel.data.fulfillmentStatus"
            :disabled="viewModel.disabled"
            @change="controller.change"
          >
            <option value="pending">Pending</option>
            <option value="fulfilled">Fulfilled</option>
          </select>
          <p v-if="viewModel.fieldErrors.fulfillmentStatus" class="field-error">
            {{ viewModel.fieldErrors.fulfillmentStatus.message }}
          </p>
        </div>
        <div>
          <label for="shipping-address">Shipping Address</label>
          <input
            id="shipping-address"
            name="shippingAddress"
            type="text"
            :value="viewModel.data.shippingAddress"
            :disabled="viewModel.disabled"
            @input="controller.change"
          />
          <p v-if="viewModel.fieldErrors.shippingAddress" class="field-error">
            {{ viewModel.fieldErrors.shippingAddress.message }}
          </p>
        </div>
        <div>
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
      <p>Loading order...</p>
    </div>
  </div>
</template>

<style scoped>
.order-page {
  --baseline: 15px;
  padding: var(--baseline) calc(var(--baseline) * 3);
  font-family: Arial, Helvetica, sans-serif;
}

.title {
  font-weight: 500;
  font-size: calc(var(--baseline) * 2);
}

.order-parameters {
  display: flex;
  flex-direction: column;
  gap: var(--baseline);
  padding: var(--baseline) 0;
}

.order-parameters > div {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.field-error {
  margin: 0;
  color: #b91c1c;
}
</style>
