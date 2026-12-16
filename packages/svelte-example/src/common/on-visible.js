// Svelte action: calls back once, when the node comes within 200px of the viewport
export const onVisible = (node, callback) => {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    observer.disconnect()
    callback()
  }, {rootMargin: '200px'})
  observer.observe(node)

  return {destroy: () => observer.disconnect()}
}
