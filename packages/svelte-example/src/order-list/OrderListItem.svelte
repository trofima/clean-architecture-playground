<script>
  import {fade} from 'svelte/transition'
  import deleteIcon from '../assets/delete.svg'

  let {itemData, isSkeleton, controller} = $props()

  const handleOpen = () => {
    if (!isSkeleton) controller.open(itemData.id)
  }

  const handleKeydown = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      handleOpen()
    }
  }

  const handleRemove = (event) => {
    event.stopPropagation()
    if (!isSkeleton) controller.remove(itemData.id)
  }

  const statusTone = (status) =>
    status === 'paid' || status === 'fulfilled' ? 'success' : 'pending'
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_to_interactive_role -->
<li
  class="order-item"
  class:updating={itemData.updating}
  class:skeleton={isSkeleton}
  role="button"
  tabindex={isSkeleton ? -1 : 0}
  onclick={handleOpen}
  onkeydown={handleKeydown}
  transition:fade={{duration: 150}}
>
  <div class="cell user-cell">
    {#if isSkeleton}
      <span class="shimmer bar-lg"></span>
    {:else}
      <span class="user-name">{itemData.userName}</span>
    {/if}
  </div>

  <div class="cell muted tabular">
    {#if isSkeleton}
      <span class="shimmer bar-md"></span>
    {:else}
      {itemData.createdDate}
    {/if}
  </div>

  <div class="cell sum tabular">
    {#if isSkeleton}
      <span class="shimmer bar-sm"></span>
    {:else}
      ${itemData.sum}
    {/if}
  </div>

  <div class="cell">
    {#if isSkeleton}
      <span class="shimmer bar-pill"></span>
    {:else}
      <span class="badge {statusTone(itemData.paymentStatus)}">
        {itemData.paymentStatus}
      </span>
    {/if}
  </div>

  <div class="cell">
    {#if isSkeleton}
      <span class="shimmer bar-pill"></span>
    {:else}
      <span class="badge {statusTone(itemData.fulfillmentStatus)}">
        {itemData.fulfillmentStatus}
      </span>
    {/if}
  </div>

  <div class="cell actions">
    {#if !isSkeleton}
      <button
        type="button"
        class="delete-button"
        aria-label="Delete order"
        disabled={itemData.updating}
        onclick={handleRemove}
      >
        <img src={deleteIcon} alt="" />
      </button>
    {/if}
  </div>
</li>

<style>
  .order-item {
    display: grid;
    grid-template-columns: 2.2fr 1.8fr 1.1fr 1.3fr 1.3fr 52px;
    gap: 1rem;
    align-items: center;
    padding: 0.9rem 1.25rem;
    border-top: 1px solid var(--border-subtle);
    background: var(--bg-surface);
    cursor: pointer;
    transition: background-color 0.16s ease, box-shadow 0.16s ease;
  }

  .order-item:hover:not(.skeleton):not(.updating) {
    background: var(--svelte-orange-soft);
    box-shadow: inset 3px 0 0 var(--svelte-orange);
  }

  .order-item.updating {
    opacity: 0.55;
    background: var(--bg-subtle);
    cursor: progress;
  }

  .order-item.skeleton {
    cursor: default;
  }

  .cell {
    min-width: 0;
    font-size: 0.9375rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .user-name {
    font-weight: 600;
    color: var(--text-primary);
  }

  .muted {
    color: var(--text-secondary);
    font-size: 0.875rem;
  }

  .sum {
    font-weight: 600;
    color: var(--text-primary);
  }

  .tabular {
    font-variant-numeric: tabular-nums;
  }

  .badge {
    display: inline-flex;
    align-items: center;
    padding: 0.22rem 0.65rem;
    border-radius: 999px;
    font-size: 0.78rem;
    font-weight: 600;
    letter-spacing: 0.01em;
    text-transform: capitalize;
    border: 1px solid transparent;
  }

  .badge.success {
    background: var(--status-success-bg);
    color: var(--status-success-text);
    border-color: var(--status-success-border);
  }

  .badge.pending {
    background: var(--status-pending-bg);
    color: var(--status-pending-text);
    border-color: var(--status-pending-border);
  }

  .actions {
    display: flex;
    justify-content: flex-end;
  }

  .delete-button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    padding: 0;
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    background: transparent;
    cursor: pointer;
    transition: background-color 0.15s ease, border-color 0.15s ease;
  }

  .delete-button:hover:not(:disabled) {
    background: var(--status-error-bg);
    border-color: var(--status-error-border);
  }

  .delete-button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .delete-button img {
    width: 18px;
    height: 18px;
    opacity: 0.7;
  }

  .delete-button:hover:not(:disabled) img {
    opacity: 1;
  }

  .shimmer {
    display: inline-block;
    height: 0.9rem;
    border-radius: 999px;
    background: linear-gradient(90deg, #eceef3 25%, #f6f7fa 50%, #eceef3 75%);
    background-size: 200% 100%;
    animation: shimmer 1.2s ease-in-out infinite;
  }

  .bar-lg {
    width: 72%;
  }

  .bar-md {
    width: 80%;
  }

  .bar-sm {
    width: 55%;
  }

  .bar-pill {
    width: 68px;
    height: 1.4rem;
  }

  @keyframes shimmer {
    0% {
      background-position: 200% 0;
    }
    100% {
      background-position: -200% 0;
    }
  }
</style>
