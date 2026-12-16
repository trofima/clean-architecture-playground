// Calls back once when the node comes within 200px of the viewport
export const onVisible = (node, callback) => {
  if (typeof IntersectionObserver === 'undefined') return () => {}

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    observer.disconnect()
    callback()
  }, {rootMargin: '200px'})
  observer.observe(node)

  return () => observer.disconnect()
}
