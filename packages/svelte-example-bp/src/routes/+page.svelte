<script lang="ts">
  import {onMount} from 'svelte'
  import {
    Alert,
    Button,
    Card,
    Spinner,
    Table,
    TableBody,
    TableBodyCell,
    TableBodyRow,
    TableHead,
    TableHeadCell,
  } from 'flowbite-svelte'
  import {ExclamationCircleSolid, RefreshOutline, TrashBinOutline} from 'flowbite-svelte-icons'
  import {describeError, toApiError} from '#lib/api/api-error.ts'
  import {getOrderList, getToasts} from '#lib/context.ts'
  import {formatDate, formatSum} from '#lib/format.ts'
  import {openOrder} from '#lib/orders/navigation.ts'
  import StatusBadge from '#lib/orders/StatusBadge.svelte'
  import {onVisible} from '#lib/ui/on-visible.ts'
  import PageHeader from '#lib/ui/PageHeader.svelte'

  // The list lives as long as the app (see the root layout): this page only shows it, loading it the first time
  const orderList = getOrderList()
  const toasts = getToasts()
  onMount(() => {
    orderList.renderOnce()
  })

  const isSkeleton = $derived(orderList.loading && !orderList.orders.length)
  const canLoadMore = $derived(orderList.hasMore && !orderList.loading && !orderList.error)
  const isLoadingMore = $derived(orderList.loading && !isSkeleton)

  // The column heads stick right under the toolbar, whose height changes as it wraps
  let toolbarHeight = $state(0)

  const open = async (id: string) => {
    if (orderList.updating.has(id)) return
    await openOrder(id).catch((error: unknown) => toasts.error(toApiError(error).message))
  }

  const openByKey = (event: KeyboardEvent, id: string) => {
    // Keys pressed on controls nested in the row (the delete button) are theirs
    if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return
    // Space would scroll the page too
    event.preventDefault()
    void open(id)
  }

  const remove = (event: MouseEvent, id: string) => {
    // The delete button sits inside the clickable order row: its click must not open the order too
    event.stopPropagation()
    void orderList.remove(id)
  }
</script>

<svelte:head>
  <title>Order List — Svelte Example BP</title>
</svelte:head>

{#snippet placeholder(width: string)}
  <div class="h-2.5 {width} animate-pulse rounded-full bg-gray-200 dark:bg-gray-700"></div>
{/snippet}

<main class="mx-auto max-w-5xl px-4 py-8">
  <PageHeader subtitle="Clean Architecture Playground">
    {#snippet actions()}
      <Button color="alternative" disabled={orderList.loading} onclick={() => orderList.refresh()}>
        <RefreshOutline class="me-2 h-4 w-4 {orderList.loading ? 'animate-spin' : ''}" />
        {orderList.loading ? 'Refreshing...' : 'Refresh orders'}
      </Button>
    {/snippet}
  </PageHeader>

  <Card size="xl" role="region" aria-label="Order list">
    <!-- Sticky, with the column heads, so paging stays in sight while the list scrolls infinitely -->
    <div
      class="sticky top-0 z-20 flex flex-wrap items-baseline justify-between gap-2 rounded-t-lg bg-white p-5 dark:bg-gray-800"
      bind:offsetHeight={toolbarHeight}
    >
      <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Order List</h2>
      <p class="text-sm text-gray-500 dark:text-gray-400" data-testid="paging">
        Page <span class="font-medium text-gray-900 tabular-nums dark:text-white">{orderList.page}/{orderList.totalPages}</span>
        · <span class="font-medium text-gray-900 tabular-nums dark:text-white">{orderList.orders.length}</span> of
        <span class="font-medium text-gray-900 tabular-nums dark:text-white">{orderList.total}</span> orders
      </p>
    </div>

    {#if orderList.error}
      <Alert color="red" class="m-5 mt-0">
        {#snippet icon()}<ExclamationCircleSolid class="h-5 w-5" />{/snippet}
        <span class="font-medium">Failed to load orders:</span>
        {describeError(orderList.error)}
      </Alert>
    {:else}
      <!-- Its wrapper scrolls on overflow, which would keep the column heads from sticking -->
      <Table hoverable={!isSkeleton} border={false} classes={{div: 'overflow-visible'}}>
        <TableHead class="sticky z-10" style="top: {toolbarHeight}px">
          <TableHeadCell>User Name</TableHeadCell>
          <TableHeadCell>Created Date</TableHeadCell>
          <TableHeadCell class="text-right">Sum</TableHeadCell>
          <TableHeadCell>Payment</TableHeadCell>
          <TableHeadCell>Fulfillment</TableHeadCell>
          <TableHeadCell><span class="sr-only">Actions</span></TableHeadCell>
        </TableHead>
        <TableBody>
          {#if isSkeleton}
            {#each {length: 3}, index (index)}
              <TableBodyRow aria-hidden="true">
                <TableBodyCell>{@render placeholder('w-32')}</TableBodyCell>
                <TableBodyCell>{@render placeholder('w-28')}</TableBodyCell>
                <TableBodyCell>{@render placeholder('ml-auto w-16')}</TableBodyCell>
                <TableBodyCell>{@render placeholder('w-16')}</TableBodyCell>
                <TableBodyCell>{@render placeholder('w-20')}</TableBodyCell>
                <TableBodyCell></TableBodyCell>
              </TableBodyRow>
            {/each}
          {:else}
            {#each orderList.orders as order (order.id)}
              {@const updating = orderList.updating.has(order.id)}
              <TableBodyRow
                class="cursor-pointer {updating ? 'pointer-events-none opacity-50' : ''}"
                tabindex={0}
                aria-busy={updating}
                onclick={() => open(order.id)}
                onkeydown={(event: KeyboardEvent) => openByKey(event, order.id)}
              >
                <TableBodyCell class="font-medium text-gray-900 dark:text-white">{order.userName ?? ''}</TableBodyCell>
                <TableBodyCell class="tabular-nums">{formatDate(order.createdDate)}</TableBodyCell>
                <TableBodyCell class="text-right font-medium text-gray-900 tabular-nums dark:text-white">{formatSum(order.sum)}</TableBodyCell>
                <TableBodyCell><StatusBadge status={order.paymentStatus} /></TableBodyCell>
                <TableBodyCell><StatusBadge status={order.fulfillmentStatus} /></TableBodyCell>
                <TableBodyCell class="text-right">
                  {#if updating}
                    <Spinner size="5" aria-label="Updating order" />
                  {:else}
                    <Button
                      color="alternative"
                      size="xs"
                      class="border-0 p-2 hover:text-red-600"
                      aria-label="Delete order"
                      onclick={(event: MouseEvent) => remove(event, order.id)}
                    >
                      <TrashBinOutline class="h-4 w-4" />
                    </Button>
                  {/if}
                </TableBodyCell>
              </TableBodyRow>
            {/each}
          {/if}
        </TableBody>
      </Table>
    {/if}
  </Card>

  <!-- Made again after every page load, so it loads the next page as long as it stays in view -->
  {#if canLoadMore}
    <div class="h-px" aria-hidden="true" {@attach onVisible(() => orderList.loadMore())}></div>
  {/if}
  <p class="mt-6 flex min-h-5 items-center justify-center gap-2 text-sm text-gray-500 dark:text-gray-400" role="status">
    {#if isLoadingMore}
      <Spinner size="4" aria-hidden="true" /> Loading more orders...
    {/if}
  </p>
</main>
