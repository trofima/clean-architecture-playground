<script>
  import {fade} from 'svelte/transition'
  import svelteLogo from '../assets/svelte-logo.svg'
  import {onVisible} from '../common/on-visible.js'
  import OrderListItem from './OrderListItem.svelte'

  let {viewModel, controller} = $props()
</script>

<main class="page" in:fade={{duration: 160}}>
  <header class="brand-header">
    <div class="brand-title">
      <img src={svelteLogo} alt="Svelte logo" class="brand-logo" />
      <div>
        <h1>Svelte Example</h1>
        <p class="subtitle">Clean Architecture Playground</p>
      </div>
    </div>

    <button
      type="button"
      class="btn-primary"
      disabled={viewModel.loading}
      onclick={controller.refresh}
    >
      {viewModel.loading ? 'Refreshing...' : 'Refresh orders'}
    </button>
  </header>

  <section class="orders-card" aria-label="Order list">
    <div class="toolbar">
      <h2>Order List</h2>
      <span class="count-pill">
        Total orders: <strong>{viewModel.total}</strong>
      </span>
    </div>

    <div class="table-head" aria-hidden="true">
      <span>User Name</span>
      <span>Created Date</span>
      <span>Sum</span>
      <span>Payment</span>
      <span>Fulfillment</span>
      <span></span>
    </div>

    {#if viewModel.error}
      <div class="error-banner" role="alert" transition:fade={{duration: 150}}>
        <strong>Failed to load orders</strong>
        <p>
          {viewModel.error.message}{viewModel.error.code ? ` (${viewModel.error.code})` : ''}
        </p>
      </div>
    {:else}
      <ul class="order-list">
        {#each viewModel.list as order (order.id)}
          <OrderListItem
            itemData={order}
            isSkeleton={viewModel.isSkeleton}
            {controller}
          />
        {/each}
      </ul>
    {/if}
  </section>

  <!-- Re-created after every page load, so it loads the next page as long as it stays in view -->
  {#if viewModel.canLoadMore}
    <div class="load-more-trigger" aria-hidden="true" use:onVisible={controller.loadMore}></div>
  {/if}

  {#if viewModel.isLoadingMore}
    <p class="loading-more" role="status" transition:fade={{duration: 150}}>Loading more orders...</p>
  {/if}
</main>

<style>
  .page {
    max-width: 1040px;
    margin: 0 auto;
    padding: 2.25rem 1.5rem 3.5rem;
  }

  .brand-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    margin-bottom: 1.75rem;
  }

  .brand-title {
    display: flex;
    align-items: center;
    gap: 0.9rem;
  }

  .brand-logo {
    width: 40px;
    height: 48px;
    flex-shrink: 0;
  }

  h1 {
    margin: 0;
    font-size: 1.75rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--text-primary);
    line-height: 1.15;
  }

  .subtitle {
    margin: 0.2rem 0 0;
    font-size: 0.875rem;
    color: var(--svelte-slate);
  }

  .orders-card {
    background: var(--bg-surface);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-card);
    overflow: hidden;
  }

  .toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1.15rem 1.25rem;
    border-bottom: 1px solid var(--border-subtle);
  }

  h2 {
    margin: 0;
    font-size: 1.1rem;
    font-weight: 600;
    color: var(--text-primary);
  }

  .count-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    padding: 0.3rem 0.75rem;
    border-radius: 999px;
    background: var(--svelte-orange-soft);
    border: 1px solid var(--svelte-orange-border);
    color: var(--svelte-orange);
    font-size: 0.85rem;
    font-variant-numeric: tabular-nums;
  }

  .table-head {
    display: grid;
    grid-template-columns: 2.2fr 1.8fr 1.1fr 1.3fr 1.3fr 52px;
    gap: 1rem;
    padding: 0.7rem 1.25rem;
    background: var(--bg-subtle);
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: var(--svelte-slate);
  }

  .order-list {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .error-banner {
    margin: 1.25rem;
    padding: 1rem 1.15rem;
    border-radius: var(--radius-md);
    background: var(--status-error-bg);
    border: 1px solid var(--status-error-border);
    color: var(--status-error-text);
  }

  .error-banner p {
    margin: 0.35rem 0 0;
    font-size: 0.9rem;
  }

  .load-more-trigger {
    height: 1px;
  }

  .loading-more {
    margin: 1.5rem 0 0;
    text-align: center;
    font-size: 0.9rem;
    color: var(--svelte-slate);
  }

  .btn-primary,
  .btn-secondary {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0.65rem 1.2rem;
    border-radius: var(--radius-md);
    font-size: 0.9rem;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.1s ease;
  }

  .btn-primary {
    border: 1px solid var(--svelte-orange);
    background: var(--svelte-orange);
    color: #ffffff;
  }

  .btn-primary:hover:not(:disabled) {
    background: var(--svelte-orange-hover);
    border-color: var(--svelte-orange-hover);
  }

  .btn-secondary {
    border: 1px solid var(--svelte-orange-border);
    background: var(--bg-surface);
    color: var(--svelte-orange);
  }

  .btn-secondary:hover:not(:disabled) {
    background: var(--svelte-orange-soft);
    border-color: var(--svelte-orange);
  }

  .btn-primary:active:not(:disabled),
  .btn-secondary:active:not(:disabled) {
    transform: translateY(1px);
  }

  .btn-primary:disabled,
  .btn-secondary:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
</style>
