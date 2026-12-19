import {useRef} from 'react'
import {usePreventRemove} from 'expo-router'

// Asks `confirm` before the screen is left, however the user leaves (header Back, hardware back, or browser back).
// Leaving is intercepted only while `needsConfirmation` (intercepting also turns off iOS swipe-back); `confirm` decides
export const useConfirmLeaving = (needsConfirmation: boolean, confirm: (() => Promise<boolean>) | undefined) => {
  const confirmRef = useRef(confirm)
  confirmRef.current = confirm
  const askingRef = useRef(false)

  const disablePrevention = usePreventRemove(needsConfirmation, ({repeat}) => {
    if (!confirmRef.current || askingRef.current) return
    askingRef.current = true

    void confirmRef.current()
      .then((canLeave) => {
        if (!canLeave) return
        disablePrevention()
        repeat()
      })
      .finally(() => {
        askingRef.current = false
      })
  })
}
