// Calls back once when the node comes within 50px of the viewport
export const onVisible = (node, callback) => {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    observer.disconnect()
    callback()
  }, {rootMargin: '50px'})
  observer.observe(node)

  return () => observer.disconnect()
}
