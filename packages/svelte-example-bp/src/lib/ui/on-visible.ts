import type {Attachment} from 'svelte/attachments'

// An attachment calling back once, when its element comes within 200px of the viewport
export const onVisible = (callback: () => void): Attachment<Element> => (element) => {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry?.isIntersecting) return
    observer.disconnect()
    callback()
  }, {rootMargin: '200px'})
  observer.observe(element)
  return () => observer.disconnect()
}
