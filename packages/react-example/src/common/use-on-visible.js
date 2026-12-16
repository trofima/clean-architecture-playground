import {useEffect, useRef} from 'react'

// Calls back once when the observed element comes within 200px of the viewport
export const useOnVisible = (callback) => {
  const ref = useRef(null)
  const callbackRef = useRef(callback)
  callbackRef.current = callback

  useEffect(() => {
    const node = ref.current
    if (!node || typeof IntersectionObserver === 'undefined') return

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      callbackRef.current()
    }, {rootMargin: '200px'})
    observer.observe(node)

    return () => observer.disconnect()
  }, [])

  return ref
}
