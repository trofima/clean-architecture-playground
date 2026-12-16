import {useLayoutEffect, useRef} from 'react'

// Hiding content resets the window scroll: save it before the DOM switches to the covering page, restore it after
export const usePreserveScroll = (isCovered) => {
  const savedScrollYRef = useRef(0)
  const wasCoveredRef = useRef(isCovered)

  if (isCovered && !wasCoveredRef.current && typeof window !== 'undefined')
    savedScrollYRef.current = window.scrollY
  wasCoveredRef.current = isCovered

  useLayoutEffect(() => {
    if (typeof window === 'undefined') return
    window.scrollTo(0, isCovered ? 0 : savedScrollYRef.current)
  }, [isCovered])
}
