import {useEffect, useLayoutEffect, useRef, type RefObject} from 'react'

export interface EndReachedLoading {
  canLoad: () => boolean
  load: () => unknown
  threshold?: number
}

// Loads when the page is scrolled to within `threshold` pixels of its end, checked as the user scrolls and as the
// element (the page content) changes size. Like a native list's "end reached", it loads once for each height of the
// content: a load that adds nothing, a failed one, is not repeated until the user scrolls away and back.
// While it cannot load, the end is not taken as reached.
export const useEndReached = (ref: RefObject<HTMLElement | null>, {canLoad, load, threshold = 50}: EndReachedLoading) => {
  // Updated before the browser reports the new layout, so a check never asks the functions of an earlier render
  const loadingRef = useRef({canLoad, load})
  useLayoutEffect(() => {
    loadingRef.current = {canLoad, load}
  })

  useEffect(() => {
    const element = ref.current
    if (!element) return
    let reachedAtHeight: number | undefined
    const check = () => {
      // The page is never shorter than the window, so only the content's own height tells that it grew
      const height = element.offsetHeight
      const nearEnd = document.documentElement.scrollHeight - window.scrollY - window.innerHeight <= threshold
      if (!height || !nearEnd) reachedAtHeight = undefined
      else if (reachedAtHeight !== height && loadingRef.current.canLoad()) {
        reachedAtHeight = height
        loadingRef.current.load()
      }
    }

    const resizeObserver = new ResizeObserver(check)
    resizeObserver.observe(element)
    window.addEventListener('scroll', check, {passive: true})
    window.addEventListener('resize', check)
    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
    }
  }, [ref, threshold])
}
