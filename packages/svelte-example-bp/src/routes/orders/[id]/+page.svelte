<script lang="ts">
  import {Alert, Spinner} from 'flowbite-svelte'
  import {ExclamationCircleSolid} from 'flowbite-svelte-icons'
  import {describeError, toApiError} from '#lib/api/api-error.ts'
  import {getToasts} from '#lib/context.ts'
  import {closeOrder} from '#lib/orders/navigation.ts'
  import OrderEditor from '#lib/orders/OrderEditor.svelte'
  import OrderLayout from '#lib/orders/OrderLayout.svelte'
  import type {PageProps} from './$types'

  let {data, params}: PageProps = $props()

  const toasts = getToasts()
  const close = () => closeOrder().catch((error: unknown) => toasts.error(toApiError(error).message))
</script>

<svelte:head>
  <title>Order #{params.id} — Svelte Example BP</title>
</svelte:head>

<!-- Each order gets its own editor: a new one is awaited when the id changes -->
{#await data.order}
  <OrderLayout backDisabled>
    <div class="flex flex-col items-center gap-3 py-16 text-gray-500 dark:text-gray-400" role="status">
      <Spinner size="8" aria-hidden="true" />
      <p class="text-sm">Loading order...</p>
    </div>
  </OrderLayout>
{:then order}
  <OrderEditor {order} />
{:catch error}
  <OrderLayout onback={close}>
    <Alert color="red">
      {#snippet icon()}<ExclamationCircleSolid class="h-5 w-5" />{/snippet}
      <span class="font-medium">Order loading failed with error:</span>
      {describeError(toApiError(error))}
    </Alert>
  </OrderLayout>
{/await}
