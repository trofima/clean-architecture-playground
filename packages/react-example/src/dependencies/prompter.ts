import type {ConfirmationOptions, Prompter} from '@clean-architecture-playground/core'

export interface PendingConfirmation {
  message: string
  type: ConfirmationOptions['type']
  resolve: (confirmed: boolean) => void
}

type Subscriber = () => void

// Core decides when to ask the user, and what: this decides how it looks.
// Confirmations drive a Mantine Modal host.
export class ReactPrompter implements Prompter {
  #pending: PendingConfirmation | undefined
  readonly #subscribers = new Set<Subscriber>()

  subscribe = (subscriber: Subscriber) => {
    this.#subscribers.add(subscriber)
    return () => {
      this.#subscribers.delete(subscriber)
    }
  }

  getSnapshot = () => this.#pending

  confirm(message: string, {type}: ConfirmationOptions): Promise<boolean> {
    if (this.#pending) this.#pending.resolve(false)
    return new Promise<boolean>((resolve) => {
      const finish = (confirmed: boolean) => {
        this.#pending = undefined
        this.#emit()
        resolve(confirmed)
      }
      this.#pending = {message, type, resolve: finish}
      this.#emit()
    })
  }

  #emit() {
    this.#subscribers.forEach((subscriber) => subscriber())
  }
}
