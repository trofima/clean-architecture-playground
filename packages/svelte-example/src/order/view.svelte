<script>
  import {fade, slide} from 'svelte/transition'
  import svelteLogo from '../assets/svelte-logo.svg'

  let {viewModel, controller} = $props()
</script>

<svelte:head>
  <title>
    {viewModel.state === 'content' ? `Order #${viewModel.data.id}` : 'Order'} — Svelte Example
  </title>
</svelte:head>

{#snippet readonlyField(id, label, value, tabular = false)}
  <div class="field">
    <label for={id}>{label}</label>
    <input {id} {value} class:tabular disabled />
  </div>
{/snippet}

<main class="page" in:fade={{duration: 160}}>
  <header class="brand-header">
    <div class="brand-title">
      <img src={svelteLogo} alt="Svelte logo" class="brand-logo" />
      <div>
        <h1>Svelte Example</h1>
        <p class="subtitle">Order Details</p>
      </div>
    </div>

    <div class="header-actions">
      <button
        id="back"
        type="button"
        class="btn-secondary"
        disabled={viewModel.backButton.disabled}
        onclick={controller.close}
      >
        ← {viewModel.backButton.label}
      </button>
      <button
        id="save"
        type="button"
        class="btn-primary"
        disabled={viewModel.saveButton.disabled}
        onclick={controller.save}
      >
        {viewModel.saveButton.label}
      </button>
    </div>
  </header>

  <section class="order-card">
    {#if viewModel.state === 'content'}
      <div id="order-data" in:fade={{duration: 160}}>
        <div class="card-header">
          <h2>
            Order <span id="order-id" class="order-number">#{viewModel.data.id}</span>
          </h2>
          <span class="sum-pill">${viewModel.data.sum}</span>
        </div>

        <div class="order-parameters">
          {@render readonlyField('user-name', 'User Name', viewModel.data.user)}
          {@render readonlyField('sum', 'Sum', `$${viewModel.data.sum}`, true)}
          {@render readonlyField('created-date', 'Created Date', viewModel.data.createdDate, true)}
          {@render readonlyField('updated-date', 'Updated Date', viewModel.data.updatedDate, true)}

          <div class="field">
            <label for="payment-status">Payment Status</label>
            <select
              id="payment-status"
              name="paymentStatus"
              value={viewModel.data.paymentStatus}
              disabled={viewModel.disabled}
              class:invalid={Boolean(viewModel.fieldErrors.paymentStatus)}
              onchange={controller.change}
            >
              <option value="unpaid">Unpaid</option>
              <option value="paid">Paid</option>
            </select>
            {#if viewModel.fieldErrors.paymentStatus}
              <p class="field-error" transition:slide={{duration: 140}}>
                {viewModel.fieldErrors.paymentStatus.message}
              </p>
            {/if}
          </div>

          <div class="field">
            <label for="fulfillment-status">Fulfillment Status</label>
            <select
              id="fulfillment-status"
              name="fulfillmentStatus"
              value={viewModel.data.fulfillmentStatus}
              disabled={viewModel.disabled}
              class:invalid={Boolean(viewModel.fieldErrors.fulfillmentStatus)}
              onchange={controller.change}
            >
              <option value="pending">Pending</option>
              <option value="fulfilled">Fulfilled</option>
            </select>
            {#if viewModel.fieldErrors.fulfillmentStatus}
              <p class="field-error" transition:slide={{duration: 140}}>
                {viewModel.fieldErrors.fulfillmentStatus.message}
              </p>
            {/if}
          </div>

          <div class="field span-full">
            <label for="shipping-address">Shipping Address</label>
            <input
              id="shipping-address"
              name="shippingAddress"
              type="text"
              value={viewModel.data.shippingAddress}
              disabled={viewModel.disabled}
              class:invalid={Boolean(viewModel.fieldErrors.shippingAddress)}
              oninput={controller.change}
            />
            {#if viewModel.fieldErrors.shippingAddress}
              <p class="field-error" transition:slide={{duration: 140}}>
                {viewModel.fieldErrors.shippingAddress.message}
              </p>
            {/if}
          </div>

          <div class="field span-full">
            <label for="billing-address">Billing Address</label>
            <input id="billing-address" type="text" value={viewModel.data.billingAddress} disabled />
          </div>
        </div>
      </div>
    {:else if viewModel.state === 'error'}
      <div class="error-state" role="alert" in:fade={{duration: 150}}>
        <strong>{viewModel.error.title}</strong>
        <p>{viewModel.error.description}</p>
      </div>
    {:else}
      <div class="loading-state" role="status" in:fade={{duration: 120}}>
        <span class="spinner" aria-hidden="true"></span>
        <p>Loading order...</p>
      </div>
    {/if}
  </section>
</main>

<style>
  .page {
    max-width: 760px;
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
    gap: 0.85rem;
  }

  .brand-logo {
    width: 36px;
    height: 43px;
    flex-shrink: 0;
  }

  h1 {
    margin: 0;
    font-size: 1.5rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    color: var(--text-primary);
    line-height: 1.15;
  }

  .subtitle {
    margin: 0.2rem 0 0;
    font-size: 0.85rem;
    color: var(--svelte-slate);
  }

  .header-actions {
    display: flex;
    align-items: center;
    gap: 0.65rem;
  }

  .order-card {
    background: var(--bg-surface);
    border: 1px solid var(--border-subtle);
    border-radius: var(--radius-lg);
    box-shadow: var(--shadow-card);
    overflow: hidden;
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1.2rem 1.5rem;
    border-bottom: 1px solid var(--border-subtle);
    background: var(--bg-subtle);
  }

  h2 {
    margin: 0;
    font-size: 1.15rem;
    font-weight: 600;
    color: var(--text-primary);
  }

  .order-number {
    color: var(--svelte-orange);
    font-variant-numeric: tabular-nums;
  }

  .sum-pill {
    padding: 0.3rem 0.75rem;
    border-radius: 999px;
    background: var(--svelte-orange-soft);
    border: 1px solid var(--svelte-orange-border);
    color: var(--svelte-orange);
    font-size: 0.9rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .order-parameters {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1.15rem 1.25rem;
    padding: 1.5rem;
  }

  .field {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }

  .span-full {
    grid-column: 1 / -1;
  }

  label {
    font-size: 0.8rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: var(--svelte-slate);
  }

  input,
  select {
    width: 100%;
    padding: 0.6rem 0.8rem;
    border: 1px solid var(--border-strong);
    border-radius: var(--radius-sm);
    font-size: 0.9375rem;
    color: var(--text-primary);
    background: var(--bg-surface);
    transition: border-color 0.15s ease, box-shadow 0.15s ease;
  }

  input:hover:not(:disabled),
  select:hover:not(:disabled) {
    border-color: var(--svelte-orange);
  }

  input:disabled,
  select:disabled {
    background: var(--bg-subtle);
    border-color: var(--border-subtle);
    color: var(--text-secondary);
    cursor: default;
  }

  .tabular {
    font-variant-numeric: tabular-nums;
  }

  .invalid {
    border-color: var(--status-error-text);
    background: var(--status-error-bg);
  }

  .field-error {
    margin: 0;
    font-size: 0.82rem;
    font-weight: 500;
    color: var(--status-error-text);
  }

  .loading-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.9rem;
    padding: 4.5rem 1.5rem;
    color: var(--svelte-slate);
  }

  .loading-state p {
    margin: 0;
    font-size: 0.95rem;
    font-weight: 500;
  }

  .spinner {
    width: 34px;
    height: 34px;
    border: 3px solid var(--svelte-orange-soft);
    border-top-color: var(--svelte-orange);
    border-radius: 50%;
    animation: spin 0.75s linear infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .error-state {
    margin: 1.5rem;
    padding: 1.25rem;
    border-radius: var(--radius-md);
    background: var(--status-error-bg);
    border: 1px solid var(--status-error-border);
    color: var(--status-error-text);
  }

  .error-state p {
    margin: 0.4rem 0 0;
    font-size: 0.92rem;
  }

  .btn-primary,
  .btn-secondary {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 0.6rem 1.15rem;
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
    border: 1px solid var(--border-strong);
    background: var(--bg-surface);
    color: var(--text-primary);
  }

  .btn-secondary:hover:not(:disabled) {
    border-color: var(--svelte-orange);
    color: var(--svelte-orange);
    background: var(--svelte-orange-soft);
  }

  .btn-primary:active:not(:disabled),
  .btn-secondary:active:not(:disabled) {
    transform: translateY(1px);
  }

  .btn-primary:disabled,
  .btn-secondary:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  @media (max-width: 600px) {
    .order-parameters {
      grid-template-columns: 1fr;
    }
  }
</style>
