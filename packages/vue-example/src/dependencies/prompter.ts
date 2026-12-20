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
    if (this.pending.value) this.pending.value.resolve(false)
    return new Promise<boolean>((resolve) => {
      const finish = (confirmed: boolean) => {
        this.pending.value = undefined
        resolve(confirmed)
      }
      this.pending.value = {message, type, resolve: finish}
    })
  }
}
