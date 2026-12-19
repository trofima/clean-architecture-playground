import {goto, preloadCode} from '$app/navigation'
import {resolve} from '$app/paths'
import {page} from '$app/state'

// A navigation failing to load its page would end on SvelteKit's error page. So the page's code is loaded first:
// when that fails the navigation doesn't start, and rejects with why.

// The order remembers it was opened from the list, across reloads too, so closing it can go back there
export const openOrder = async (id: string) => {
  await preloadCode('/orders/[id]')
  // resolve takes the id as it goes in the path
  await goto(resolve('/orders/[id]', {id: encodeURIComponent(id)}), {state: {openedInApp: true}, persistState: true})
}

// An order opened directly (a link, a bookmark) is replaced by the list: going back would leave the app
export const closeOrder = async () => {
  await preloadCode('/')
  if (page.state.openedInApp) history.back()
  else await goto(resolve('/'), {replace: true})
}
