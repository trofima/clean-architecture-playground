<script>
  import {Alert, Badge, Button, Card, Helper, Input, Label, Select, Spinner} from 'flowbite-svelte'
  import {ArrowLeftOutline, ExclamationCircleSolid} from 'flowbite-svelte-icons'
  import PageHeader from '../common/PageHeader.svelte'

  let {viewModel, controller} = $props()

  const statusOptions = {
    paymentStatus: [{value: 'unpaid', name: 'Unpaid'}, {value: 'paid', name: 'Paid'}],
    fulfillmentStatus: [{value: 'pending', name: 'Pending'}, {value: 'fulfilled', name: 'Fulfilled'}],
  }
</script>

{#snippet readonlyField(id, label, value)}
  <div>
    <Label for={id} class="mb-2">{label}</Label>
    <Input {id} {value} readonly class="tabular-nums" />
  </div>
{/snippet}

{#snippet fieldError(error)}
  {#if error}<Helper color="red" class="mt-2">{error}</Helper>{/if}
{/snippet}

{#snippet statusField(id, name, label, value, error, disabled)}
  <div>
    <Label for={id} color={error ? 'red' : undefined} class="mb-2">{label}</Label>
    <Select
      {id}
      items={statusOptions[name]}
      {value}
      {disabled}
      placeholder=""
      aria-invalid={Boolean(error)}
      onchange={(event) => controller.change(name, event.currentTarget.value)}
    />
    {@render fieldError(error)}
  </div>
{/snippet}

<!-- A form, so Enter in a field saves, as the Save button does -->
<form class="mx-auto max-w-3xl px-4 py-8" onsubmit={controller.submit}>
  <PageHeader subtitle="Order Details">
    {#snippet actions()}
      <Button color="alternative" disabled={viewModel.backButton.disabled} onclick={controller.close}>
        <ArrowLeftOutline class="me-2 h-4 w-4" />
        {viewModel.backButton.label}
      </Button>
      <Button type="submit" disabled={viewModel.saveButton.disabled} loading={viewModel.disabled}>
        {viewModel.saveButton.label}
      </Button>
    {/snippet}
  </PageHeader>

  <Card size="xl" class="p-6">
    {#if viewModel.state === 'content'}
      {@const {data, fields, disabled} = viewModel}
      <div class="mb-6 flex items-start justify-between gap-4">
        <div>
          <h2 class="text-lg font-semibold text-gray-900 dark:text-white">
            Order <span class="text-gray-500 tabular-nums dark:text-gray-400">#{data.id}</span>
          </h2>
          <p class="text-sm text-gray-500 dark:text-gray-400">{data.user}</p>
        </div>
        <Badge large class="tabular-nums">{data.sum}</Badge>
      </div>

      <div class="grid gap-6 sm:grid-cols-2">
        {@render readonlyField('user-name', 'User Name', data.user)}
        {@render readonlyField('sum', 'Sum', data.sum)}
        {@render readonlyField('created-date', 'Created Date', data.createdDate)}
        {@render readonlyField('updated-date', 'Updated Date', data.updatedDate)}
        {@render statusField('payment-status', 'paymentStatus', 'Payment Status', data.paymentStatus, fields.paymentStatus.error, disabled)}
        {@render statusField('fulfillment-status', 'fulfillmentStatus', 'Fulfillment Status', data.fulfillmentStatus, fields.fulfillmentStatus.error, disabled)}

        <div class="sm:col-span-2">
          <Label for="shipping-address" color={fields.shippingAddress.error ? 'red' : undefined} class="mb-2">
            Shipping Address
          </Label>
          <Input
            id="shipping-address"
            value={data.shippingAddress}
            {disabled}
            color={fields.shippingAddress.error ? 'red' : 'default'}
            aria-invalid={Boolean(fields.shippingAddress.error)}
            oninput={(event) => controller.change('shippingAddress', event.currentTarget.value)}
          />
          {@render fieldError(fields.shippingAddress.error)}
        </div>

        <div class="sm:col-span-2">
          {@render readonlyField('billing-address', 'Billing Address', data.billingAddress)}
        </div>
      </div>
    {:else if viewModel.state === 'error'}
      <Alert color="red">
        {#snippet icon()}<ExclamationCircleSolid class="h-5 w-5" />{/snippet}
        <span class="font-medium">{viewModel.error.title}:</span>
        {viewModel.error.description}
      </Alert>
    {:else}
      <div class="flex flex-col items-center gap-3 py-16 text-gray-500 dark:text-gray-400" role="status">
        <Spinner size="8" aria-hidden="true" />
        <p class="text-sm">Loading order...</p>
      </div>
    {/if}
  </Card>
</form>
