<script>
  import {
    Alert,
    Badge,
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
  import {CheckCircleSolid, ClockSolid, ExclamationCircleSolid, RefreshOutline, TrashBinOutline} from 'flowbite-svelte-icons'
  import PageHeader from '../common/PageHeader.svelte'
  import {onVisible} from '../common/on-visible.js'

  let {viewModel, controller} = $props()

  // The column heads stick right under the toolbar, whose height changes as it wraps
  let toolbarHeight = $state(0)
</script>

{#snippet status(label, tone)}
  <Badge color={tone === 'success' ? 'green' : 'yellow'} class="gap-1 capitalize">
    {#if tone === 'success'}
      <CheckCircleSolid class="h-3 w-3" />
    {:else}
      <ClockSolid class="h-3 w-3" />
    {/if}
    {label}
  </Badge>
{/snippet}

{#snippet placeholder(width)}
  <div class="h-2.5 {width} animate-pulse rounded-full bg-gray-200 dark:bg-gray-700"></div>
{/snippet}

<main class="mx-auto max-w-5xl px-4 py-8">
  <PageHeader subtitle="Clean Architecture Playground">
    {#snippet actions()}
      <Button color="alternative" disabled={viewModel.refreshButton.disabled} onclick={controller.refresh}>
        <RefreshOutline class="me-2 h-4 w-4 {viewModel.refreshButton.disabled ? 'animate-spin' : ''}" />
        {viewModel.refreshButton.label}
      </Button>
    {/snippet}
  </PageHeader>

  <Card size="xl" aria-label="Order list">
    <!-- Sticky, with the column heads, so paging stays in sight while the list scrolls infinitely -->
    <div
      class="sticky top-0 z-20 flex flex-wrap items-baseline justify-between gap-2 rounded-t-lg bg-white p-5 dark:bg-gray-800"
      bind:offsetHeight={toolbarHeight}
    >
      <h2 class="text-lg font-semibold text-gray-900 dark:text-white">Order List</h2>
      <p class="text-sm text-gray-500 dark:text-gray-400">
        Page <span class="font-medium text-gray-900 tabular-nums dark:text-white">{viewModel.paging.currentPage}/{viewModel.paging.totalPages}</span>
        · <span class="font-medium text-gray-900 tabular-nums dark:text-white">{viewModel.paging.displayed}</span> of
        <span class="font-medium text-gray-900 tabular-nums dark:text-white">{viewModel.paging.total}</span> orders
      </p>
    </div>

    {#if viewModel.error}
      <Alert color="red" class="m-5 mt-0">
        {#snippet icon()}<ExclamationCircleSolid class="h-5 w-5" />{/snippet}
        <span class="font-medium">{viewModel.error.title}:</span>
        {viewModel.error.description}
      </Alert>
    {:else}
      <!-- Its wrapper scrolls on overflow, which would keep the column heads from sticking -->
      <Table hoverable={!viewModel.isSkeleton} border={false} classes={{div: 'overflow-visible'}}>
        <TableHead class="sticky z-10" style="top: {toolbarHeight}px">
          <TableHeadCell>User Name</TableHeadCell>
          <TableHeadCell>Created Date</TableHeadCell>
          <TableHeadCell class="text-right">Sum</TableHeadCell>
          <TableHeadCell>Payment</TableHeadCell>
          <TableHeadCell>Fulfillment</TableHeadCell>
          <TableHeadCell><span class="sr-only">Actions</span></TableHeadCell>
        </TableHead>
        <TableBody>
          {#each viewModel.list as order (order.id)}
            {#if viewModel.isSkeleton}
              <TableBodyRow aria-hidden="true">
                <TableBodyCell>{@render placeholder('w-32')}</TableBodyCell>
                <TableBodyCell>{@render placeholder('w-28')}</TableBodyCell>
                <TableBodyCell>{@render placeholder('ml-auto w-16')}</TableBodyCell>
                <TableBodyCell>{@render placeholder('w-16')}</TableBodyCell>
                <TableBodyCell>{@render placeholder('w-20')}</TableBodyCell>
                <TableBodyCell></TableBodyCell>
              </TableBodyRow>
            {:else}
              <TableBodyRow
                class="cursor-pointer {order.updating ? 'pointer-events-none opacity-50' : ''}"
                tabindex={0}
                data-order-id={order.id}
                onclick={controller.open}
                onkeydown={controller.openByKey}
              >
                <TableBodyCell class="font-medium text-gray-900 dark:text-white">{order.userName}</TableBodyCell>
                <TableBodyCell class="tabular-nums">{order.createdDate}</TableBodyCell>
                <TableBodyCell class="text-right font-medium text-gray-900 tabular-nums dark:text-white">{order.sum}</TableBodyCell>
                <TableBodyCell>{@render status(order.paymentStatus, order.paymentTone)}</TableBodyCell>
                <TableBodyCell>{@render status(order.fulfillmentStatus, order.fulfillmentTone)}</TableBodyCell>
                <TableBodyCell class="text-right">
                  {#if order.updating}
                    <Spinner size="5" aria-label="Updating order" />
                  {:else}
                    <Button
                      color="alternative"
                      size="xs"
                      class="border-0 p-2 hover:text-red-600"
                      aria-label="Delete order"
                      data-order-id={order.id}
                      onclick={controller.remove}
                    >
                      <TrashBinOutline class="h-4 w-4" />
                    </Button>
                  {/if}
                </TableBodyCell>
              </TableBodyRow>
            {/if}
          {/each}
        </TableBody>
      </Table>
    {/if}
  </Card>

  <!-- Re-created after every page load, so it loads the next page as long as it stays in view -->
  {#if viewModel.canLoadMore}
    <div class="h-px" aria-hidden="true" {@attach onVisible(controller.loadMore)}></div>
  {/if}

  <p class="mt-6 flex min-h-5 items-center justify-center gap-2 text-sm text-gray-500 dark:text-gray-400" role="status">
    {#if viewModel.isLoadingMore}
      <Spinner size="4" aria-hidden="true" /> Loading more orders...
    {/if}
  </p>
</main>
