<script>
  import Order from '#lib/order/Order.svelte'

  let {params} = $props()
</script>

<svelte:head>
  <title>Order #{params.id} — Svelte Example</title>
</svelte:head>

<!-- The router keeps this page when only the id changes: each order gets its own -->
{#key params.id}
  <Order id={params.id} />
{/key}
