<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {onBeforeRouteLeave, onBeforeRouteUpdate, useRouter} from 'vue-router'
import {useTitle} from '@vueuse/core'
import Button from 'primevue/button'
import Card from 'primevue/card'
import InputText from 'primevue/inputtext'
import Message from 'primevue/message'
import ProgressBar from 'primevue/progressbar'
import ProgressSpinner from 'primevue/progressspinner'
import Select from 'primevue/select'
import {ArrowLeft} from 'lucide-vue-next'
import {useForm, type TypedSchema} from 'vee-validate'
import * as z from 'zod/mini'
import VueShell from '@/components/VueShell.vue'
import {formatCurrency, formatDate} from '@/shared/formatters'
import {useUiStore} from '@/shared/ui.store'
import {
  fulfillmentStatuses,
  paymentStatuses,
  type FulfillmentStatus,
  type Order,
  type OrderChanges,
  type PaymentStatus,
} from '../data-access/order'
import {orderChangesSchema} from '../data-access/order-schemas'
import {toApiError} from '../data-access/orders-api'
import {useOrderQuery, useSaveOrderMutation} from '../data-access/queries'

const props = defineProps<{id: string}>()

useTitle(computed(() => `Order #${props.id} — Vue Example BP`))

const router = useRouter()
const uiStore = useUiStore()
const orderQuery = useOrderQuery(() => props.id)
const saveMutation = useSaveOrderMutation()
const skipLeaveGuard = ref(false)

const pickChanges = ({paymentStatus, fulfillmentStatus, shippingAddress}: Order): OrderChanges => ({
  paymentStatus,
  fulfillmentStatus,
  shippingAddress,
})

const areSame = (one: OrderChanges, other: OrderChanges) =>
  one.paymentStatus === other.paymentStatus &&
  one.fulfillmentStatus === other.fulfillmentStatus &&
  one.shippingAddress === other.shippingAddress

const orderChangesValidation: TypedSchema<OrderChanges> = {
  __type: 'VVTypedSchema',
  async parse(rawValues) {
    const result = z.safeParse(orderChangesSchema, rawValues)
    if (result.success) return {value: result.data, errors: []}
    const fieldErrors: Record<string, string[]> = {}
    for (const issue of result.error.issues) {
      const path = String(issue.path[0] ?? '')
      fieldErrors[path] ??= []
      fieldErrors[path].push(issue.message)
    }
    return {
      errors: Object.entries(fieldErrors).map(([path, messages]) => ({path, errors: messages})),
    }
  },
}

const {values, errors, meta, defineField, resetForm, handleSubmit} = useForm<OrderChanges>({
  validationSchema: orderChangesValidation,
  initialValues: {
    paymentStatus: 'unpaid',
    fulfillmentStatus: 'pending',
    shippingAddress: '',
  },
})

const [paymentStatus] = defineField('paymentStatus', {validateOnModelUpdate: true})
const [fulfillmentStatus] = defineField('fulfillmentStatus', {validateOnModelUpdate: true})
const [shippingAddress] = defineField('shippingAddress', {validateOnModelUpdate: true})

watch(
  () => orderQuery.data.value,
  (order) => {
    if (order) {
      skipLeaveGuard.value = false
      resetForm({values: pickChanges(order)})
    }
  },
  {immediate: true},
)

const order = computed(() => orderQuery.data.value)
const loadError = computed(() => (orderQuery.isError.value ? toApiError(orderQuery.error.value) : undefined))
const saving = computed(() => saveMutation.isPending.value)
const hasUnsavedChanges = computed(() => Boolean(order.value) && !areSame(pickChanges(order.value!), values))
const canSave = computed(() => hasUnsavedChanges.value && meta.value.valid && !saving.value)

const confirmDiscard = async () => {
  if (skipLeaveGuard.value || !hasUnsavedChanges.value) return true
  const confirmed = await uiStore.ask({
    title: 'Discard changes?',
    message: 'Changes will be lost. Are you sure you want to close this order?',
    confirmLabel: 'Discard',
    tone: 'warning',
  })
  if (confirmed) skipLeaveGuard.value = true
  return confirmed
}

onBeforeRouteLeave(confirmDiscard)
onBeforeRouteUpdate(confirmDiscard)

const goBack = () => {
  const state = router.options.history.state as Record<string, unknown> | null
  if (state?.inApp) {
    router.back()
    return
  }
  void router.replace({name: 'order-list'})
}

const onSubmit = handleSubmit(async (changes) => {
  if (!order.value || !hasUnsavedChanges.value) return
  try {
    const saved = await saveMutation.mutateAsync({...order.value, ...changes})
    resetForm({values: pickChanges(saved)})
    skipLeaveGuard.value = true
    goBack()
  } catch {
    // Error toast is handled by useSaveOrderMutation's onError
  }
})
</script>

<template>
  <VueShell badge="Vue 3 Best Practices">
    <form class="page-container page-container--narrow" @submit.prevent="onSubmit">
      <header class="detail-hero">
        <div class="detail-hero__inner">
          <div>
            <template v-if="order">
              <span class="detail-hero__eyebrow">Order Record</span>
              <h1 class="detail-hero__title">Order #{{ order.id }}</h1>
              <p class="detail-hero__subtitle">
                {{ order.user.name }} · <strong class="tabular-nums">{{ formatCurrency(order.sum) }}</strong>
              </p>
            </template>
            <template v-else>
              <h1 class="detail-hero__title">Order</h1>
              <p class="detail-hero__subtitle">Order details</p>
            </template>
          </div>

          <div class="detail-actions">
            <Button
              severity="secondary"
              outlined
              style="color: #ffffff; border-color: rgba(255, 255, 255, 0.35); background: rgba(255, 255, 255, 0.1);"
              :disabled="orderQuery.isPending.value || saving"
              @click="goBack"
            >
              <template #icon>
                <ArrowLeft :size="16" />
              </template>
              Back
            </Button>
            <Button type="submit" :disabled="!canSave">
              {{ saving ? 'Saving...' : 'Save' }}
            </Button>
          </div>
        </div>
      </header>

      <ProgressBar v-if="saving" mode="indeterminate" style="height: 4px; margin-bottom: 1.25rem;" />

      <div v-if="order" class="detail-stack">
        <Card>
          <template #content>
            <h2 class="section-heading">Update Order</h2>

            <div class="form-grid">
              <div class="form-field">
                <label for="payment-status" class="form-label">Payment Status</label>
                <Select
                  label-id="payment-status"
                  aria-label="Payment Status"
                  :model-value="paymentStatus"
                  :options="[...paymentStatuses]"
                  :disabled="saving"
                  fluid
                  @update:model-value="(value: string) => { paymentStatus = value as PaymentStatus }"
                />
              </div>

              <div class="form-field">
                <label for="fulfillment-status" class="form-label">Fulfillment Status</label>
                <Select
                  label-id="fulfillment-status"
                  aria-label="Fulfillment Status"
                  :model-value="fulfillmentStatus"
                  :options="[...fulfillmentStatuses]"
                  :disabled="saving"
                  fluid
                  @update:model-value="(value: string) => { fulfillmentStatus = value as FulfillmentStatus }"
                />
              </div>

              <div class="form-field form-field--full">
                <label for="shipping-address" class="form-label">Shipping Address</label>
                <InputText
                  id="shipping-address"
                  name="shippingAddress"
                  type="text"
                  :model-value="shippingAddress"
                  :disabled="saving"
                  :invalid="Boolean(errors.shippingAddress)"
                  fluid
                  @update:model-value="(value) => { shippingAddress = value ?? '' }"
                />
                <p v-if="errors.shippingAddress" class="field-error">
                  {{ errors.shippingAddress }}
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
                <InputText id="user-name" :model-value="order.user.name" disabled fluid />
              </div>

              <div class="form-field">
                <label for="sum" class="form-label">Sum</label>
                <InputText id="sum" :model-value="formatCurrency(order.sum)" class="tabular-nums" disabled fluid />
              </div>

              <div class="form-field">
                <label for="created-date" class="form-label">Created Date</label>
                <InputText
                  id="created-date"
                  :model-value="formatDate(order.createdDate)"
                  class="tabular-nums"
                  disabled
                  fluid
                />
              </div>

              <div class="form-field">
                <label for="updated-date" class="form-label">Updated Date</label>
                <InputText
                  id="updated-date"
                  :model-value="formatDate(order.updatedDate)"
                  class="tabular-nums"
                  disabled
                  fluid
                />
              </div>

              <div class="form-field form-field--full">
                <label for="billing-address" class="form-label">Billing Address</label>
                <InputText id="billing-address" :model-value="order.user.billingAddress" disabled fluid />
              </div>
            </div>
          </template>
        </Card>
      </div>

      <Card v-else-if="loadError">
        <template #content>
          <Message severity="error">
            <div>
              <strong>Order loading failed with error</strong>
              <div>{{ loadError.message }}{{ loadError.code ? ` (${loadError.code})` : '' }}</div>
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
