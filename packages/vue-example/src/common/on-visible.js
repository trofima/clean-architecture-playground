const observers = new WeakMap()

// Vue directive: calls back once when the element comes within 200px of the viewport
export const vOnVisible = {
  mounted(el, binding) {
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      observer.disconnect()
      binding.value()
    }, {rootMargin: '200px'})
    observer.observe(el)
    observers.set(el, observer)
  },
  unmounted(el) {
    observers.get(el)?.disconnect()
    observers.delete(el)
  },
}
