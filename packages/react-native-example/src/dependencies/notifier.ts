import type {Notification, Notifier} from '@clean-architecture-playground/core'
import {ExternalStore} from './external-store'

export interface ActiveNotification {
  id: number
  message: string
}

// Core decides when to notify the user, and what to say: this decides how it looks.
// Errors show as non-blocking Material 3 Snackbars.
export class PaperNotifier extends ExternalStore<ActiveNotification | undefined> implements Notifier {
  #nextId = 1

  constructor() {
    super(undefined)
  }

  dismiss = () => {
    if (this.getSnapshot()) this.set(undefined)
  }

  async notify({message}: Notification) {
    this.set({id: this.#nextId++, message})
  }
}
