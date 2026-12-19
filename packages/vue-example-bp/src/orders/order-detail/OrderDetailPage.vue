<script setup lang="ts">
import {computed, ref, watch} from 'vue'
import {onBeforeRouteLeave, onBeforeRouteUpdate, useRouter} from 'vue-router'
import {useTitle} from '@vueuse/core'
import {AlertCircle, ArrowLeft, Loader2} from 'lucide-vue-next'
import {useForm, type TypedSchema} from 'vee-validate'
import * as z from 'zod/mini'
import VueShell from '@/components/VueShell.vue'
import Alert from '@/components/ui/Alert.vue'
import Button from '@/components/ui/Button.vue'
import Card from '@/components/ui/Card.vue'
import Input from '@/components/ui/Input.vue'
import Label from '@/components/ui/Label.vue'
import Select from '@/components/ui/Select.vue'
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
    <form class="mx-auto max-w-4xl px-6 py-8 lg:px-10 lg:py-10" @submit.prevent="onSubmit">
      <header class="mb-6 overflow-hidden rounded-2xl bg-gradient-to-r from-[#0f241d] via-[#13382c] to-[#0f766e] p-6 text-white shadow-[0_14px_34px_-16px_rgba(6,78,59,0.55)]">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <template v-if="order">
              <span class="inline-block rounded-full bg-white/15 px-3 py-0.5 text-xs font-medium text-emerald-100">
                Order Record
              </span>
              <h1 class="mt-2 text-2xl font-bold tracking-tight">Order #{{ order.id }}</h1>
              <p class="mt-1 text-sm text-emerald-100/85">
                {{ order.user.name }} · <span class="font-semibold tabular-nums text-white">{{ formatCurrency(order.sum) }}</span>
              </p>
            </template>
            <template v-else>
              <h1 class="text-2xl font-bold tracking-tight">Order</h1>
              <p class="mt-1 text-sm text-emerald-100/85">Order details</p>
            </template>
          </div>

          <div class="flex items-center gap-2.5">
            <Button
              variant="outline"
              class="border-white/25 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              :disabled="orderQuery.isPending.value || saving"
              @click="goBack"
            >
              <ArrowLeft />
              Back
            </Button>
            <Button
              type="submit"
              class="bg-emerald-400 text-[#0b1f18] hover:bg-emerald-300"
              :disabled="!canSave"
            >
              {{ saving ? 'Saving...' : 'Save' }}
            </Button>
          </div>
        </div>
      </header>

      <div v-if="saving" class="mb-5 h-1 w-full overflow-hidden rounded-full bg-emerald-100">
        <div class="h-full w-1/3 animate-pulse bg-emerald-600" />
      </div>

      <div v-if="order" class="space-y-6">
        <Card class="overflow-hidden rounded-2xl border-emerald-950/10 p-6 shadow-[0_8px_24px_-14px_rgba(6,78,59,0.14)]">
          <h2 class="mb-5 text-sm font-semibold uppercase tracking-wider text-emerald-800">
            Update Order
          </h2>

          <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div class="flex flex-col gap-1.5">
              <Label for="payment-status">Payment Status</Label>
              <Select
                id="payment-status"
                :model-value="paymentStatus"
                :options="paymentStatuses"
                :disabled="saving"
                @update:model-value="(value) => { paymentStatus = value as PaymentStatus }"
              />
            </div>

            <div class="flex flex-col gap-1.5">
              <Label for="fulfillment-status">Fulfillment Status</Label>
              <Select
                id="fulfillment-status"
                :model-value="fulfillmentStatus"
                :options="fulfillmentStatuses"
                :disabled="saving"
                @update:model-value="(value) => { fulfillmentStatus = value as FulfillmentStatus }"
              />
            </div>

            <div class="flex flex-col gap-1.5 sm:col-span-2">
              <Label for="shipping-address">Shipping Address</Label>
              <Input
                id="shipping-address"
                name="shippingAddress"
                type="text"
                :model-value="shippingAddress"
                :disabled="saving"
                :aria-invalid="Boolean(errors.shippingAddress) || undefined"
                @update:model-value="(value) => { shippingAddress = value }"
              />
              <p v-if="errors.shippingAddress" class="text-xs font-medium text-destructive">
                {{ errors.shippingAddress }}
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
              <Input id="user-name" :model-value="order.user.name" disabled />
            </div>

            <div class="flex flex-col gap-1.5">
              <Label for="sum">Sum</Label>
              <Input id="sum" :model-value="formatCurrency(order.sum)" class="tabular-nums" disabled />
            </div>

            <div class="flex flex-col gap-1.5">
              <Label for="created-date">Created Date</Label>
              <Input id="created-date" :model-value="formatDate(order.createdDate)" class="tabular-nums" disabled />
            </div>

            <div class="flex flex-col gap-1.5">
              <Label for="updated-date">Updated Date</Label>
              <Input id="updated-date" :model-value="formatDate(order.updatedDate)" class="tabular-nums" disabled />
            </div>

            <div class="flex flex-col gap-1.5 sm:col-span-2">
              <Label for="billing-address">Billing Address</Label>
              <Input id="billing-address" type="text" :model-value="order.user.billingAddress" disabled />
            </div>
          </div>
        </Card>
      </div>

      <Card v-else-if="loadError" class="rounded-2xl p-6">
        <Alert variant="destructive">
          <AlertCircle />
          <div>
            <h5 class="font-semibold leading-none tracking-tight">Order loading failed with error</h5>
            <div class="mt-1 text-sm opacity-90">
              {{ loadError.message }}{{ loadError.code ? ` (${loadError.code})` : '' }}
            </div>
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
