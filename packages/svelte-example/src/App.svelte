<script>
  import {setContext} from 'svelte'
  import {appNavigator} from './dependencies/navigator.js'
  import OrderList from './order-list/index.svelte'
  import Order from './order/index.svelte'

  let {orderManagement} = $props()
  setContext('orderManagement', orderManagement)

  const isOrderOpen = $derived($appNavigator.pathname === '/order')

  // The list stays mounted, but hiding it resets the window scroll: save it before the DOM switches, restore it after
  let listScrollY = 0
  $effect.pre(() => {
    if (isOrderOpen) listScrollY = window.scrollY
  })
  $effect(() => {
    window.scrollTo(0, isOrderOpen ? 0 : listScrollY)
  })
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
