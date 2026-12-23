import {ref, shallowRef} from 'vue'
import {defineStore} from 'pinia'

export interface ConfirmationRequest {
  message: string
  tone: 'danger' | 'warning'
}

interface PendingConfirmation extends ConfirmationRequest {
  resolve: (confirmed: boolean) => void
}

export const useUiStore = defineStore('ui', () => {
  const pending = shallowRef<PendingConfirmation | undefined>(undefined)
  const removingIds = ref<string[]>([])

  const ask = (request: ConfirmationRequest): Promise<boolean> => {
    pending.value?.resolve(false)
    const {promise, resolve} = Promise.withResolvers<boolean>()
    pending.value = {...request, resolve}
    return promise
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
