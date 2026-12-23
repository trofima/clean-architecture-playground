import {shallowRef, type ShallowRef} from 'vue'
import type {ConfirmationOptions, Prompter} from '@clean-architecture-playground/core'

export interface PendingConfirmation {
  message: string
  type: ConfirmationOptions['type']
  resolve: (confirmed: boolean) => void
}

export class VuePrompter implements Prompter {
  readonly pending: ShallowRef<PendingConfirmation | undefined> = shallowRef(undefined)

  confirm(message: string, {type}: ConfirmationOptions): Promise<boolean> {
    this.pending.value?.resolve(false)
    const {promise, resolve} = Promise.withResolvers<boolean>()
    this.pending.value = {
      message,
      type,
      resolve: (confirmed) => {
        this.pending.value = undefined
        resolve(confirmed)
      },
    }
    return promise
  }
}
