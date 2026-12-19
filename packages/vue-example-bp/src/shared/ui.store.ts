import {ref, shallowRef} from 'vue'
import {defineStore} from 'pinia'

export interface ConfirmationRequest {
  title: string
  message: string
  confirmLabel: string
  tone: 'danger' | 'warning'
}

interface PendingConfirmation extends ConfirmationRequest {
  resolve: (confirmed: boolean) => void
}

export const useUiStore = defineStore('ui', () => {
  const pending = shallowRef<PendingConfirmation | undefined>(undefined)
  const removingIds = ref<string[]>([])

  const ask = (request: ConfirmationRequest): Promise<boolean> => {
    if (pending.value) pending.value.resolve(false)
    return new Promise<boolean>((resolve) => {
      pending.value = {...request, resolve}
    })
  }

  const answer = (confirmed: boolean) => {
    const current = pending.value
    if (!current) return
    pending.value = undefined
    current.resolve(confirmed)
  }

  const markRemoving = (id: string) => {
    if (!removingIds.value.includes(id)) removingIds.value = [...removingIds.value, id]
  }

  const unmarkRemoving = (id: string) => {
    removingIds.value = removingIds.value.filter((removingId) => removingId !== id)
  }

  const isRemoving = (id: string) => removingIds.value.includes(id)

  return {pending, removingIds, ask, answer, markRemoving, unmarkRemoving, isRemoving}
})
