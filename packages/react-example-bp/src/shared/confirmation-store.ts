import {create} from 'zustand'

export type ConfirmationType = 'danger' | 'warning'

export interface Confirmation {
  message: string
  type: ConfirmationType
  resolve: (confirmed: boolean) => void
}

interface ConfirmationState {
  pending: Confirmation | undefined
}

// The confirmation asked of the user, answered from the dialog
export const useConfirmationStore = create<ConfirmationState>(() => ({pending: undefined}))

// Asks the user to confirm: a new question cancels the one still open
export const confirm = (message: string, {type}: {type: ConfirmationType}) => {
  useConfirmationStore.getState().pending?.resolve(false)
  return new Promise<boolean>((resolve) => {
    useConfirmationStore.setState({
      pending: {
        message,
        type,
        resolve: (confirmed) => {
          useConfirmationStore.setState({pending: undefined})
          resolve(confirmed)
        },
      },
    })
  })
}
