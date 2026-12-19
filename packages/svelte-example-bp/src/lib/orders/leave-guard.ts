import {beforeNavigate, goto} from '$app/navigation'

// Guards leaving the page being initialized, by any navigation within the app: links, back and forward, goto.
// While it needs confirming, the navigation is cancelled and the user asked; when confirmed, it is made again,
// and then confirm must no longer be needed. Navigations made while asking are dropped.
// Leaving the app (a reload, closing the tab, another site) is not guarded: the app cannot ask the user then.
export const guardLeaving = ({needsConfirming, confirm}: {needsConfirming: () => boolean, confirm: () => Promise<boolean>}) => {
  let confirming = false
  beforeNavigate((navigation) => {
    if (navigation.willUnload || !needsConfirming()) return
    navigation.cancel()
    if (confirming) return
    confirming = true
    // SvelteKit undoes a cancelled back/forward navigation by traversing back. The browser drops traversals
    // started before that is done, which it tells by a popstate event (that SvelteKit ignores)
    const undone = navigation.type === 'popstate' ? nextPopstate() : undefined
    void confirm().then(async (confirmed) => {
      confirming = false
      if (!confirmed) return
      if (navigation.type === 'popstate') {
        await undone
        history.go(navigation.delta)
        return
      }
      // The URL SvelteKit was navigating to: already resolved
      // eslint-disable-next-line svelte/no-navigation-without-resolve
      if (navigation.to) await goto(navigation.to.url)
    })
  })
}

const nextPopstate = () => new Promise((resolve) => addEventListener('popstate', resolve, {once: true}))
