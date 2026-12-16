// Call during component initialization.
// Hiding content resets the window scroll: save it before the DOM switches to the covering page, restore it after
export const preserveScroll = (isCovered) => {
  let savedScrollY = 0

  $effect.pre(() => {
    if (isCovered()) savedScrollY = window.scrollY
  })

  $effect(() => {
    window.scrollTo(0, isCovered() ? 0 : savedScrollY)
  })
}
