import {watchEffect, type Ref} from 'vue'

export interface EndReachedLoading {
  canLoad: () => boolean
  load: () => unknown
  threshold?: number
}

// Loads when the page is scrolled to within `threshold` pixels of its end, checked as the user scrolls and as the
// element (the page content) changes size. Like a native list's "end reached", it loads once for each height of the
// content: a load that adds nothing, a failed one, is not repeated until the user scrolls away and back.
// While it cannot load, the end is not taken as reached.
export const useEndReached = (element: Ref<HTMLElement | null>, {canLoad, load, threshold = 50}: EndReachedLoading) => {
  // After rendering, so the template ref is set
  watchEffect((onCleanup) => {
    const node = element.value
    if (!node) return
    let reachedAtHeight: number | undefined
    const check = () => {
      // The page is never shorter than the window, so only the content's own height tells that it grew
      const height = node.offsetHeight
      const nearEnd = document.documentElement.scrollHeight - window.scrollY - window.innerHeight <= threshold
      if (!height || !nearEnd) reachedAtHeight = undefined
      else if (reachedAtHeight !== height && canLoad()) {
        reachedAtHeight = height
        load()
      }
    }

    const resizeObserver = new ResizeObserver(check)
    resizeObserver.observe(node)
    window.addEventListener('scroll', check, {passive: true})
    window.addEventListener('resize', check)
    onCleanup(() => {
      resizeObserver.disconnect()
      window.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
    })
  }, {flush: 'post'})
}
