// Hiding content resets the window scroll: save it before the DOM switches to the covering page, restore it after
export const createScrollPreserver = () => {
  let savedScrollY = 0
  let wasCovered = false

  return {
    beforeUpdate(isCovered) {
      if (isCovered && !wasCovered && typeof window !== 'undefined')
        savedScrollY = window.scrollY
    },
    afterUpdate(isCovered) {
      if (isCovered !== wasCovered && typeof window !== 'undefined')
        window.scrollTo(0, isCovered ? 0 : savedScrollY)
      wasCovered = isCovered
    },
  }
}
