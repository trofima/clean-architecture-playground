<script>
  import {setContext} from 'svelte'
  import {appNavigator} from './dependencies/navigator.js'
  import OrderList from './order-list/index.svelte'
  import Order from './order/index.svelte'

  let {orderManagement} = $props()
  setContext('orderManagement', orderManagement)
</script>

{#if $appNavigator.pathname === '/order'}
  {#key $appNavigator.query.id}
    <Order orderId={$appNavigator.query.id} />
  {/key}
{:else}
  <OrderList />
{/if}
