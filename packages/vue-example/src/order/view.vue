<script setup lang="ts">
import Button from 'primevue/button'
import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressBar from 'primevue/progressbar'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import {ArrowLeft} from 'lucide-vue-next'
import VueShell from '@/components/VueShell.vue'
import type {OrderController, OrderViewModel} from './presenter'

const props = defineProps<{
  viewModel: OrderViewModel
  controller: OrderController
}>()

const paymentOptions = ['unpaid', 'paid']
const fulfillmentOptions = ['pending', 'fulfilled']

const handleSubmit = () => {
  void props.controller.save()
}
</script>

<template>
  <VueShell badge="Clean Architecture">
    <form class="page-container page-container--narrow" @submit.prevent="handleSubmit">
      <header class="detail-hero">
        <div class="detail-hero__inner">
          <div>
            <template v-if="props.viewModel.data">
              <span class="detail-hero__eyebrow">Order Record</span>
              <h1 class="detail-hero__title">
                Order <span id="order-id">#{{ props.viewModel.data.id }}</span>
              </h1>
              <p class="detail-hero__subtitle">
                {{ props.viewModel.data.user }} · <strong class="tabular-nums">{{ props.viewModel.data.sum }}</strong>
              </p>
            </template>
            <template v-else>
              <h1 class="detail-hero__title">Order</h1>
              <p class="detail-hero__subtitle">Order details</p>
            </template>
          </div>

          <div class="detail-actions">
            <Button
              id="back"
              :label="props.viewModel.backButton.label"
              severity="secondary"
              outlined
              style="color: #ffffff; border-color: rgba(255, 255, 255, 0.35); background: rgba(255, 255, 255, 0.1);"
              :disabled="props.viewModel.backButton.disabled"
              @click="props.controller.close()"
            >
              <template #icon>
                <ArrowLeft :size="16" />
              </template>
            </Button>
            <Button id="save" type="submit" :disabled="props.viewModel.saveButton.disabled">
              {{ props.viewModel.saveButton.label }}
            </Button>
          </div>
        </div>
      </header>

      <ProgressBar
        v-if="props.viewModel.saving"
        mode="indeterminate"
        style="height: 4px; margin-bottom: 1.25rem;"
      />

      <div v-if="props.viewModel.state === 'content' && props.viewModel.data" id="order-data" class="detail-stack">
        <Card>
          <template #content>
            <h2 class="section-heading">Update Order</h2>

            <div class="form-grid">
              <div class="form-field">
                <label for="payment-status" class="form-label">Payment Status</label>
                <Select
                  label-id="payment-status"
                  aria-label="Payment Status"
                  :model-value="props.viewModel.data.paymentStatus"
                  :options="paymentOptions"
                  :disabled="props.viewModel.disabled"
                  :invalid="Boolean(props.viewModel.fieldErrors.paymentStatus)"
                  fluid
                  @update:model-value="(value: string) => props.controller.change('paymentStatus', value)"
                />
                <p v-if="props.viewModel.fieldErrors.paymentStatus" class="field-error">
                  {{ props.viewModel.fieldErrors.paymentStatus.message }}
                </p>
              </div>

              <div class="form-field">
                <label for="fulfillment-status" class="form-label">Fulfillment Status</label>
                <Select
                  label-id="fulfillment-status"
                  aria-label="Fulfillment Status"
                  :model-value="props.viewModel.data.fulfillmentStatus"
                  :options="fulfillmentOptions"
                  :disabled="props.viewModel.disabled"
                  :invalid="Boolean(props.viewModel.fieldErrors.fulfillmentStatus)"
                  fluid
                  @update:model-value="(value: string) => props.controller.change('fulfillmentStatus', value)"
                />
                <p v-if="props.viewModel.fieldErrors.fulfillmentStatus" class="field-error">
                  {{ props.viewModel.fieldErrors.fulfillmentStatus.message }}
                </p>
              </div>

              <div class="form-field form-field--full">
                <label for="shipping-address" class="form-label">Shipping Address</label>
                <InputText
                  id="shipping-address"
                  name="shippingAddress"
                  type="text"
                  :model-value="props.viewModel.data.shippingAddress"
                  :disabled="props.viewModel.disabled"
                  :invalid="Boolean(props.viewModel.fieldErrors.shippingAddress)"
                  fluid
                  @update:model-value="(value) => props.controller.change('shippingAddress', value ?? '')"
                />
                <p v-if="props.viewModel.fieldErrors.shippingAddress" class="field-error">
                  {{ props.viewModel.fieldErrors.shippingAddress.message }}
                </p>
              </div>
            </div>
          </template>
        </Card>

        <Card>
          <template #content>
            <h2 class="section-heading section-heading--muted">Customer &amp; Timestamps</h2>

            <div class="form-grid">
              <div class="form-field">
                <label for="user-name" class="form-label">User Name</label>
                <InputText id="user-name" :model-value="props.viewModel.data.user" disabled fluid />
              </div>

              <div class="form-field">
                <label for="sum" class="form-label">Sum</label>
                <InputText id="sum" :model-value="props.viewModel.data.sum" class="tabular-nums" disabled fluid />
              </div>

              <div class="form-field">
                <label for="created-date" class="form-label">Created Date</label>
                <InputText
                  id="created-date"
                  :model-value="props.viewModel.data.createdDate"
                  class="tabular-nums"
                  disabled
                  fluid
                />
              </div>

              <div class="form-field">
                <label for="updated-date" class="form-label">Updated Date</label>
                <InputText
                  id="updated-date"
                  :model-value="props.viewModel.data.updatedDate"
                  class="tabular-nums"
                  disabled
                  fluid
                />
              </div>

              <div class="form-field form-field--full">
                <label for="billing-address" class="form-label">Billing Address</label>
                <InputText id="billing-address" :model-value="props.viewModel.data.billingAddress" disabled fluid />
              </div>
            </div>
          </template>
        </Card>
      </div>

      <Card v-else-if="props.viewModel.state === 'error' && props.viewModel.error">
        <template #content>
          <Message severity="error">
            <div>
              <strong>{{ props.viewModel.error.title }}</strong>
              <div>{{ props.viewModel.error.description }}</div>
            </div>
          </Message>
        </template>
      </Card>

      <Card v-else>
        <template #content>
          <div class="center-state" role="status">
            <ProgressSpinner aria-label="Loading order" style="width: 36px; height: 36px;" stroke-width="5" />
            <p style="margin: 0; font-size: 0.875rem; font-weight: 500;">Loading order...</p>
          </div>
        </template>
      </Card>
    </form>
  </VueShell>
</template>
