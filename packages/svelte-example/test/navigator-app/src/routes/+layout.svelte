<script>
  import {beforeNavigate, goto, preloadCode} from '$app/navigation'
  import {page} from '$app/state'
  import {KitNavigator} from '#lib/dependencies/navigator.js'

  // Wires the navigator as the app does, and hands it to the tests
  let {children} = $props()

  const navigator = new KitNavigator({goto, preloadCode, page, window})
  beforeNavigate(navigator.beforeNavigate)
  window.kitNavigator = navigator
</script>

{@render children()}
