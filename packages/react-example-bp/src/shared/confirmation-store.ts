import {create} from 'zustand'

export interface ConfirmationRequest {
  title: string
  message: string
  confirmLabel: string
  tone: 'danger' | 'warning'
}

interface PendingConfirmation extends ConfirmationRequest {
  resolve: (confirmed: boolean) => void
}

interface ConfirmationState {
  pending: PendingConfirmation | undefined
  removingIds: string[]
  ask: (request: ConfirmationRequest) => Promise<boolean>
  answer: (confirmed: boolean) => void
  markRemoving: (id: string) => void
  unmarkRemoving: (id: string) => void
}

export const useUiStore = create<ConfirmationState>((set, get) => ({
  pending: undefined,
  removingIds: [],

  ask: (request) => {
    const current = get().pending
    if (current) current.resolve(false)
    return new Promise<boolean>((resolve) => {
      set({
        pending: {
          ...request,
          resolve,
        },
      })
    })
  },

  answer: (confirmed) => {
    const current = get().pending
    if (!current) return
    set({pending: undefined})
    current.resolve(confirmed)
  },

  markRemoving: (id) =>
    set((state) => (state.removingIds.includes(id) ? state : {removingIds: [...state.removingIds, id]})),

  unmarkRemoving: (id) =>
    set((state) => ({removingIds: state.removingIds.filter((removingId) => removingId !== id)})),
}))
