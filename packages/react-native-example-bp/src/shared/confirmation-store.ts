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

export interface SnackbarNotice {
  id: number
  message: string
}

interface UiState {
  pending: PendingConfirmation | undefined
  removingIds: string[]
  snackbar: SnackbarNotice | undefined
  ask: (request: ConfirmationRequest) => Promise<boolean>
  answer: (confirmed: boolean) => void
  markRemoving: (id: string) => void
  unmarkRemoving: (id: string) => void
  notifyError: (message: string) => void
  dismissSnackbar: () => void
}

let nextSnackbarId = 1

export const useUiStore = create<UiState>((set, get) => ({
  pending: undefined,
  removingIds: [],
  snackbar: undefined,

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

  notifyError: (message) =>
    set({snackbar: {id: nextSnackbarId++, message}}),

  dismissSnackbar: () =>
    set({snackbar: undefined}),
}))

export const notifyError = (message: string) => {
  useUiStore.getState().notifyError(message)
}
