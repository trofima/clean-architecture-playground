// Loads when the page is scrolled to within `threshold` pixels of its end, checked as the user scrolls and as the node
// (the page content) changes size. Like a native list's "end reached", it loads once for each height of the content:
// a load that adds nothing, a failed one, is not repeated until the user scrolls away and back.
// While it cannot load, the end is not taken as reached. A hidden node never reaches it.
export const onEndReached = (node, {canLoad, load, threshold = 50}) => {
  let reachedAtHeight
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

  return () => {
    resizeObserver.disconnect()
    window.removeEventListener('scroll', check)
    window.removeEventListener('resize', check)
  }
}
