<script setup lang="ts">
import {AlertCircle, ArrowLeft, Loader2} from 'lucide-vue-next'
import VueShell from '@/components/VueShell.vue'
import Alert from '@/components/ui/Alert.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import Input from '@/components/ui/Input.vue'
import Label from '@/components/ui/Label.vue'
import Select from '@/components/ui/Select.vue'
import type {OrderController, OrderViewModel} from './presenter'

const props = defineProps<{
  viewModel: OrderViewModel
  controller: OrderController
}>()

const paymentOptions = ['unpaid', 'paid'] as const
const fulfillmentOptions = ['pending', 'fulfilled'] as const

const handleSubmit = () => {
  void props.controller.save()
}
</script>

<template>
  <VueShell badge="Clean Architecture">
    <form class="mx-auto max-w-4xl px-6 py-8 lg:px-10 lg:py-10" @submit.prevent="handleSubmit">
      <header class="mb-6 overflow-hidden rounded-2xl bg-gradient-to-r from-[#0f241d] via-[#13382c] to-[#0f766e] p-6 text-white shadow-[0_14px_34px_-16px_rgba(6,78,59,0.55)]">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <template v-if="props.viewModel.data">
              <span class="inline-block rounded-full bg-white/15 px-3 py-0.5 text-xs font-medium text-emerald-100">
                Order Record
              </span>
              <h1 class="mt-2 text-2xl font-bold tracking-tight">
                Order <span id="order-id">#{{ props.viewModel.data.id }}</span>
              </h1>
              <p class="mt-1 text-sm text-emerald-100/85">
                {{ props.viewModel.data.user }} · <span class="font-semibold tabular-nums text-white">{{ props.viewModel.data.sum }}</span>
              </p>
            </template>
            <template v-else>
              <h1 class="text-2xl font-bold tracking-tight">Order</h1>
              <p class="mt-1 text-sm text-emerald-100/85">Order details</p>
            </template>
          </div>

          <div class="flex items-center gap-2.5">
            <Button
              id="back"
              variant="outline"
              class="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              :disabled="props.viewModel.backButton.disabled"
              @click="props.controller.close()"
            >
              <ArrowLeft />
              {{ props.viewModel.backButton.label }}
            </Button>
            <Button
              id="save"
              type="submit"
              class="bg-emerald-400 text-[#0b1f18] hover:bg-emerald-300"
              :disabled="props.viewModel.saveButton.disabled"
            >
              {{ props.viewModel.saveButton.label }}
            </Button>
          </div>
        </div>
      </header>

      <div v-if="props.viewModel.saving" class="mb-5 h-1 w-full overflow-hidden rounded-full bg-emerald-100">
        <div class="h-full w-1/3 animate-pulse bg-emerald-600" />
      </div>

      <div v-if="props.viewModel.state === 'content' && props.viewModel.data" id="order-data" class="space-y-6">
        <Card class="overflow-hidden rounded-2xl border-emerald-950/10 p-6 shadow-[0_8px_24px_-14px_rgba(6,78,59,0.14)]">
          <h2 class="mb-5 text-sm font-semibold uppercase tracking-wider text-emerald-800">
            Update Order
          </h2>

          <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div class="flex flex-col gap-1.5">
              <Label for="payment-status">Payment Status</Label>
              <Select
                id="payment-status"
                :model-value="props.viewModel.data.paymentStatus"
                :options="paymentOptions"
                :disabled="props.viewModel.disabled"
                :invalid="Boolean(props.viewModel.fieldErrors.paymentStatus)"
                @update:model-value="(value) => props.controller.change('paymentStatus', value)"
              />
              <p v-if="props.viewModel.fieldErrors.paymentStatus" class="text-xs font-medium text-destructive">
                {{ props.viewModel.fieldErrors.paymentStatus.message }}
              </p>
            </div>

            <div class="flex flex-col gap-1.5">
              <Label for="fulfillment-status">Fulfillment Status</Label>
              <Select
                id="fulfillment-status"
                :model-value="props.viewModel.data.fulfillmentStatus"
                :options="fulfillmentOptions"
                :disabled="props.viewModel.disabled"
                :invalid="Boolean(props.viewModel.fieldErrors.fulfillmentStatus)"
                @update:model-value="(value) => props.controller.change('fulfillmentStatus', value)"
              />
              <p v-if="props.viewModel.fieldErrors.fulfillmentStatus" class="text-xs font-medium text-destructive">
                {{ props.viewModel.fieldErrors.fulfillmentStatus.message }}
              </p>
            </div>

            <div class="flex flex-col gap-1.5 sm:col-span-2">
              <Label for="shipping-address">Shipping Address</Label>
              <Input
                id="shipping-address"
                name="shippingAddress"
                type="text"
                :model-value="props.viewModel.data.shippingAddress"
                :disabled="props.viewModel.disabled"
                :aria-invalid="Boolean(props.viewModel.fieldErrors.shippingAddress) || undefined"
                @update:model-value="(value) => props.controller.change('shippingAddress', value)"
              />
              <p v-if="props.viewModel.fieldErrors.shippingAddress" class="text-xs font-medium text-destructive">
                {{ props.viewModel.fieldErrors.shippingAddress.message }}
              </p>
            </div>
          </div>
        </Card>

        <Card class="overflow-hidden rounded-2xl border-emerald-950/10 bg-[#f9fbf8] p-6 shadow-none">
          <h2 class="mb-5 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Customer &amp; Timestamps
          </h2>

          <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div class="flex flex-col gap-1.5">
              <Label for="user-name">User Name</Label>
              <Input id="user-name" :model-value="props.viewModel.data.user" disabled />
            </div>

            <div class="flex flex-col gap-1.5">
              <Label for="sum">Sum</Label>
              <Input id="sum" :model-value="props.viewModel.data.sum" class="tabular-nums" disabled />
            </div>

            <div class="flex flex-col gap-1.5">
              <Label for="created-date">Created Date</Label>
              <Input id="created-date" :model-value="props.viewModel.data.createdDate" class="tabular-nums" disabled />
            </div>

            <div class="flex flex-col gap-1.5">
              <Label for="updated-date">Updated Date</Label>
              <Input id="updated-date" :model-value="props.viewModel.data.updatedDate" class="tabular-nums" disabled />
            </div>

            <div class="flex flex-col gap-1.5 sm:col-span-2">
              <Label for="billing-address">Billing Address</Label>
              <Input id="billing-address" type="text" :model-value="props.viewModel.data.billingAddress" disabled />
            </div>
          </div>
        </Card>
      </div>

      <Card v-else-if="props.viewModel.state === 'error' && props.viewModel.error" class="rounded-2xl p-6">
        <Alert variant="destructive">
          <AlertCircle />
          <div>
            <h5 class="font-semibold leading-none tracking-tight">{{ props.viewModel.error.title }}</h5>
            <div class="mt-1 text-sm opacity-90">{{ props.viewModel.error.description }}</div>
          </div>
        </Alert>
      </Card>

      <Card v-else class="rounded-2xl">
        <div class="flex flex-col items-center justify-center gap-3 py-16 text-muted-foreground" role="status">
          <Loader2 class="size-8 animate-spin text-emerald-600" aria-label="Loading order" />
          <p class="text-sm font-medium">Loading order...</p>
        </div>
      </Card>
    </form>
  </VueShell>
</template>
