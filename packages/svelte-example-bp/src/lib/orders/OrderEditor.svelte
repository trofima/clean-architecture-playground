<script lang="ts">
  import {onDestroy, untrack} from 'svelte'
  import {Badge, Helper, Input, Label, Select} from 'flowbite-svelte'
  import type {EditableField, Order} from '#lib/api/schemas.ts'
  import {getConfirmation, getOrderList, getToasts} from '#lib/context.ts'
  import {formatDate, formatSum} from '#lib/format.ts'
  import {guardLeaving} from './leave-guard.ts'
  import {closeOrder} from './navigation.ts'
  import {OrderForm} from './order-form.svelte.ts'
  import OrderLayout from './OrderLayout.svelte'

  // Made for one loaded order: the page makes a new one for each
  let {order}: {order: Order} = $props()

  const orderList = getOrderList()
  const form = new OrderForm(untrack(() => order), {
    toasts: getToasts(),
    confirmation: getConfirmation(),
    onSaved: (saved) => orderList.applySaved(saved),
    close: closeOrder,
  })

  // Leaving the order any way (Back, the browser's back and forward, links) asks to confirm losing changes
  guardLeaving({needsConfirming: () => form.hasChanges, confirm: () => form.confirmDiscard()})
  onDestroy(() => form.dispose())

  const statusOptions = {
    paymentStatus: [{value: 'unpaid', name: 'Unpaid'}, {value: 'paid', name: 'Paid'}],
    fulfillmentStatus: [{value: 'pending', name: 'Pending'}, {value: 'fulfilled', name: 'Fulfilled'}],
  }

  const data = $derived(form.order)
</script>

{#snippet readonlyField(id: string, label: string, value: string)}
  <div>
    <Label for={id} class="mb-2">{label}</Label>
    <Input {id} {value} readonly class="tabular-nums" />
  </div>
{/snippet}

{#snippet fieldError(error: string | undefined)}
  {#if error}<Helper color="red" class="mt-2">{error}</Helper>{/if}
{/snippet}

{#snippet statusField(id: string, name: 'paymentStatus' | 'fulfillmentStatus', label: string)}
  {@const error = form.errors[name]}
  <div>
    <Label for={id} color={error ? 'red' : undefined} class="mb-2">{label}</Label>
    <Select
      {id}
      items={statusOptions[name]}
      value={form.values[name]}
      disabled={form.saving}
      placeholder=""
      aria-invalid={Boolean(error)}
      onchange={(event: Event) => form.change(name, (event.currentTarget as HTMLSelectElement).value as never)}
    />
    {@render fieldError(error)}
  </div>
{/snippet}

<OrderLayout
  backDisabled={form.saving}
  saveDisabled={!form.canSave}
  saving={form.saving}
  onback={() => form.close()}
  onsave={() => form.save()}
>
  <div class="mb-6 flex items-start justify-between gap-4">
    <div>
      <h2 class="text-lg font-semibold text-gray-900 dark:text-white">
        Order <span class="text-gray-500 tabular-nums dark:text-gray-400">#{data.id}</span>
      </h2>
      <p class="text-sm text-gray-500 dark:text-gray-400">{data.user.name}</p>
    </div>
    <Badge large class="tabular-nums">{formatSum(data.sum)}</Badge>
  </div>
  <div class="grid gap-6 sm:grid-cols-2">
    {@render readonlyField('user-name', 'User Name', data.user.name)}
    {@render readonlyField('sum', 'Sum', formatSum(data.sum))}
    {@render readonlyField('created-date', 'Created Date', formatDate(data.createdDate))}
    {@render readonlyField('updated-date', 'Updated Date', formatDate(data.updatedDate))}
    {@render statusField('payment-status', 'paymentStatus', 'Payment Status')}
    {@render statusField('fulfillment-status', 'fulfillmentStatus', 'Fulfillment Status')}
    <div class="sm:col-span-2">
      <Label for="shipping-address" color={form.errors.shippingAddress ? 'red' : undefined} class="mb-2">
        Shipping Address
      </Label>
      <Input
        id="shipping-address"
        value={form.values.shippingAddress}
        disabled={form.saving}
        color={form.errors.shippingAddress ? 'red' : 'default'}
        aria-invalid={Boolean(form.errors.shippingAddress)}
        oninput={(event: Event) => form.change('shippingAddress' satisfies EditableField, (event.currentTarget as HTMLInputElement).value)}
      />
      {@render fieldError(form.errors.shippingAddress)}
    </div>
    <div class="sm:col-span-2">
      {@render readonlyField('billing-address', 'Billing Address', data.user.billingAddress)}
    </div>
  </div>
</OrderLayout>
