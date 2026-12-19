<script lang="ts">
  import '../app.css'
  import {onDestroy} from 'svelte'
  import {setConfirmation, setOrderList, setToasts} from '#lib/context.ts'
  import ConfirmDialog from '#lib/notifications/ConfirmDialog.svelte'
  import {Confirmation} from '#lib/notifications/confirmation.svelte.ts'
  import ToastList from '#lib/notifications/ToastList.svelte'
  import {Toasts} from '#lib/notifications/toasts.svelte.ts'
  import {OrderList} from '#lib/orders/order-list.svelte.ts'

  let {children} = $props()

  // What lives as long as the app: notifications, confirmations, and the order list
  const toasts = setToasts(new Toasts())
  const confirmation = setConfirmation(new Confirmation())
  const orderList = setOrderList(new OrderList({toasts, confirmation}))
  onDestroy(() => orderList.dispose())
</script>

{@render children()}
<ToastList {toasts} />
<ConfirmDialog {confirmation} />
