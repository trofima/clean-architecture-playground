<script>
  import {appNavigator} from './dependencies/navigator.js'
  import OrderList from './order-list/index.svelte'
  import Order from './order/index.svelte'
</script>

{#if $appNavigator.pathname === '/order'}
  {#key $appNavigator.query.id}
    <Order orderId={$appNavigator.query.id} />
  {/key}
{:else}
  <OrderList />
{/if}
