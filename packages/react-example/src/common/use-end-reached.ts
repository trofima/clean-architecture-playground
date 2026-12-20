import {useEffect, useLayoutEffect, useRef, type RefObject} from 'react'

export interface EndReachedLoading {
  canLoad: () => boolean
  load: () => unknown
  threshold?: number
}

const scrollDownKeys = new Set(['ArrowDown', 'PageDown', 'End', ' '])

// Loads when the page is scrolled to within `threshold` pixels of its end, checked as the user scrolls and as the
// element (the page content) or the window changes size. Like a native list's "end reached", it loads once for each
// height of the content: a load that adds nothing, a failed one, is not repeated until the user scrolls away and
// back, or tries to scroll further down at the end. While it cannot load, the end is not taken as reached.
export const useEndReached = (ref: RefObject<HTMLElement | null>, {canLoad, load, threshold = 50}: EndReachedLoading) => {
  // Updated before the browser reports the new layout, so a check never asks the functions of an earlier render
  const loadingRef = useRef({canLoad, load})
  useLayoutEffect(() => {
    loadingRef.current = {canLoad, load}
  })

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const canLoad = () => loadingRef.current.canLoad()
    const load = () => loadingRef.current.load()
    // The content's own height: the page is never shorter than the window, so only the content tells it grew
    let reachedAtHeight: number | undefined
    const atEnd = () =>
      element.offsetHeight > 0 && document.documentElement.scrollHeight - window.scrollY - window.innerHeight <= threshold
    const loadHere = () => {
      reachedAtHeight = element.offsetHeight
      load()
    }
    // At the end, loads once for each height of the content
    const check = () => {
      if (!atEnd()) reachedAtHeight = undefined
      else if (reachedAtHeight !== element.offsetHeight && canLoad()) loadHere()
    }
    // Trying to scroll further down at the end loads again
    const retry = () => {
      if (atEnd() && canLoad()) loadHere()
    }

    const endReachListening = new AbortController()
    const options = {passive: true, signal: endReachListening.signal}
    window.addEventListener('scroll', check, options)
    window.addEventListener('resize', check, options)
    onScrollDownAttempt(retry, options)
    const resizeObserver = new ResizeObserver(check)
    resizeObserver.observe(element)
    endReachListening.signal.addEventListener('abort', () => resizeObserver.disconnect())

    return () => endReachListening.abort()
  }, [ref, threshold])
}

// Calls `listener` each time the user tries to scroll down, whether the page can move or not
const onScrollDownAttempt = (listener: () => void, options: AddEventListenerOptions) => {
  onScrollDownKey(listener, options)
  onWheelDown(listener, options)
  onSwipeUp(listener, options)
}

// A held key repeats: only its first press counts
const onScrollDownKey = (listener: () => void, options: AddEventListenerOptions) => {
  window.addEventListener('keydown', (event) => {
    if (!event.repeat && scrollDownKeys.has(event.key)) listener()
  }, options)
}

// One turn of the wheel sends many events: only the first counts, until the mouse moves
const onWheelDown = (listener: () => void, options: AddEventListenerOptions) => {
  let counted = false
  window.addEventListener('wheel', (event) => {
    if (event.deltaY <= 0 || counted) return
    counted = true
    listener()
  }, options)
  window.addEventListener('pointermove', () => {
    counted = false
  }, options)
}

// One swipe sends many moves: only the first upward one counts, until the next touch
const onSwipeUp = (listener: () => void, options: AddEventListenerOptions) => {
  let startY: number | undefined
  window.addEventListener('touchstart', (event) => {
    startY = event.touches[0]!.clientY
  }, options)
  window.addEventListener('touchmove', (event) => {
    if (startY === undefined || event.touches[0]!.clientY >= startY) return
    startY = undefined
    listener()
  }, options)
}
