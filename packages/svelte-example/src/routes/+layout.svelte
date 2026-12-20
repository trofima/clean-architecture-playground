<script>
  import '../app.css'
  import {onDestroy} from 'svelte'
  import {beforeNavigate, goto, preloadCode} from '$app/navigation'
  import {page} from '$app/state'
  import {makeOrderManagement} from '@clean-architecture-playground/core'
  import {setApp} from '#lib/app.js'
  import {KitNavigator} from '#lib/dependencies/navigator.js'
  import {AppNotifier} from '#lib/dependencies/notifier.svelte.js'
  import {AppPrompter} from '#lib/dependencies/prompter.svelte.js'
  import {HttpOrderStore} from '#lib/dependencies/order-store.js'
  import {HttpUserStore} from '#lib/dependencies/user-store.js'
  import ConfirmationDialog from '#lib/notifications/ConfirmationDialog.svelte'
  import Notifications from '#lib/notifications/Notifications.svelte'
  import {makeAppOrderList} from '#lib/order-list/order-list.js'

  // The composition root: it makes the app's dependencies, its order management and its order list, for the pages
  let {children} = $props()

  // fetch needs window as its `this`
  const fetch = window.fetch.bind(window)
  const navigator = new KitNavigator({goto, preloadCode, page, window})
  const notifier = new AppNotifier()
  const prompter = new AppPrompter()
  const orderManagement = makeOrderManagement({
    orderStore: new HttpOrderStore(fetch),
    userStore: new HttpUserStore(fetch),
    navigator,
    notifier,
    prompter,
  })
  const orderList = makeAppOrderList(orderManagement)
  setApp({orderManagement, orderList, navigator})

  beforeNavigate(navigator.beforeNavigate)
  onDestroy(orderList.dispose)
</script>

{@render children()}

<Notifications {notifier} />
<ConfirmationDialog {prompter} />
