import type {ConfirmationOptions, Notification, Notifier} from '@clean-architecture-playground/core'

export interface PendingConfirmation {
  message: string
  type: ConfirmationOptions['type']
  resolve: (confirmed: boolean) => void
}

export interface ActiveNotification {
  id: number
  message: string
}

type Subscriber = () => void

// Core decides when to notify or ask the user, and what to say: this decides how it looks.
// Errors show as non-blocking Material 3 Snackbars; confirmations drive a Paper Dialog host.
export class PaperNotifier implements Notifier {
  #pending: PendingConfirmation | undefined
  #notification: ActiveNotification | undefined
  #nextId = 1
  readonly #subscribers = new Set<Subscriber>()

  subscribe = (subscriber: Subscriber) => {
    this.#subscribers.add(subscriber)
    return () => {
      this.#subscribers.delete(subscriber)
    }
  }

  getConfirmationSnapshot = () => this.#pending

  getNotificationSnapshot = () => this.#notification

  dismissNotification = () => {
    if (!this.#notification) return
    this.#notification = undefined
    this.#emit()
  }

  async showNotification({message}: Notification) {
    this.#notification = {id: this.#nextId++, message}
    this.#emit()
  }

  confirm(message: string, {type}: ConfirmationOptions): Promise<boolean> {
    this.#pending?.resolve(false)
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
