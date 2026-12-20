import type {ConfirmationOptions, Prompter} from '@clean-architecture-playground/core'
import {ExternalStore} from './external-store'

export interface PendingConfirmation {
  message: string
  type: ConfirmationOptions['type']
  resolve: (confirmed: boolean) => void
}

// Core decides when to ask the user, and what: this decides how it looks.
// Confirmations drive a Paper Dialog host.
export class PaperPrompter extends ExternalStore<PendingConfirmation | undefined> implements Prompter {
  constructor() {
    super(undefined)
  }

  confirm(message: string, {type}: ConfirmationOptions): Promise<boolean> {
    this.getSnapshot()?.resolve(false)
    return new Promise<boolean>((resolve) => {
      const finish = (confirmed: boolean) => {
        this.set(undefined)
        resolve(confirmed)
      }
      this.set({message, type, resolve: finish})
    })
  }
}
