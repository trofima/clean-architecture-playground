<script>
  import {setContext} from 'svelte'
  import {appNavigator} from './dependencies/navigator.js'
  import {preserveScroll} from './common/preserve-scroll.svelte.js'
  import OrderList from './order-list/index.svelte'
  import Order from './order/index.svelte'

  let {orderManagement} = $props()
  setContext('orderManagement', orderManagement)

  const isOrderOpen = $derived($appNavigator.pathname === '/order')
  preserveScroll(() => isOrderOpen)
</script>

<svelte:head>
  <title>
    {isOrderOpen ? `Order #${$appNavigator.query.id}` : 'Order List'} — Svelte Example
  </title>
</svelte:head>

<!-- The list stays mounted while an order is open, so it keeps its state and receives order updates -->
<div hidden={isOrderOpen}>
  <OrderList />
</div>

{#if isOrderOpen}
  {#key $appNavigator.query.id}
    <Order orderId={$appNavigator.query.id} />
  {/key}
{/if}
