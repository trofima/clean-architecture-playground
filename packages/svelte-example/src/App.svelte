<script>
  import {setContext} from 'svelte'
  import {appNavigator} from './dependencies/navigator.js'
  import OrderList from './order-list/index.svelte'
  import Order from './order/index.svelte'

  let {orderManagement} = $props()
  setContext('orderManagement', orderManagement)
</script>

<svelte:head>
  <title>
    {$appNavigator.pathname === '/order' ? `Order #${$appNavigator.query.id}` : 'Order List'} — Svelte Example
  </title>
</svelte:head>

<!-- The list stays mounted while an order is open, so it keeps its state and receives order updates -->
<div hidden={$appNavigator.pathname === '/order'}>
  <OrderList />
</div>

{#if $appNavigator.pathname === '/order'}
  {#key $appNavigator.query.id}
    <Order orderId={$appNavigator.query.id} />
  {/key}
{/if}
