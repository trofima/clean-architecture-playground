import type {ConfirmationOptions, Prompter} from '@clean-architecture-playground/core'

// Core decides when to ask the user, and what: this decides how it looks.
// Confirmations drive a Mantine Modal host.
export class ReactPrompter implements Prompter {
  #confirmation: Confirmation | undefined
  readonly #subscribers = new Set<Subscriber>()

  subscribe = (subscriber: Subscriber) => {
    this.#subscribers.add(subscriber)
    return () => {
      this.#subscribers.delete(subscriber)
    }
  }

  getSnapshot = () => this.#confirmation

  confirm(message: string, {type}: ConfirmationOptions): Promise<boolean> {
    if (this.#confirmation) this.#confirmation.resolve(false)
    return new Promise<boolean>((resolve) => {
      const finish = (confirmed: boolean) => {
        this.#confirmation = undefined
        this.#emit()
        resolve(confirmed)
      }
      this.#confirmation = {message, color: colors[type], resolve: finish}
      this.#emit()
    })
  }

  #emit() {
    this.#subscribers.forEach((subscriber) => subscriber())
  }
}

export interface Confirmation {
  message: string
  color: string
  resolve: (confirmed: boolean) => void
}

// How the confirm button of each type of confirmation looks
const colors: Record<ConfirmationOptions['type'], string> = {
  warning: 'dark',
  danger: 'red',
}

type Subscriber = () => void
