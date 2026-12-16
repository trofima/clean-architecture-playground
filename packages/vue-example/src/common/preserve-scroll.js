import {watch} from 'vue'

// Hiding content resets the window scroll: save it before the DOM switches to the covering page, restore it after
export const usePreserveScroll = (isCovered) => {
  let savedScrollY = 0

  watch(isCovered, (covered) => {
    if (covered && typeof window !== 'undefined') savedScrollY = window.scrollY
  }, {flush: 'pre'})

  watch(isCovered, (covered) => {
    if (typeof window !== 'undefined')
      window.scrollTo(0, covered ? 0 : savedScrollY)
  }, {flush: 'post'})
}
