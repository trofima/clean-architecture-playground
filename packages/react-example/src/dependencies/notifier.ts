import type {ConfirmationOptions, Notification, Notifier} from '@clean-architecture-playground/core'
import {toast} from 'sonner'

export interface PendingConfirmation {
  message: string
  type: ConfirmationOptions['type']
  resolve: (confirmed: boolean) => void
}

type Subscriber = () => void

export type ToastError = (message: string) => unknown

// Core decides when to notify or ask the user, and what to say: this decides how it looks.
// Errors show as non-blocking Sonner toasts; confirmations drive a lazy-loaded AlertDialog host.
export class ReactNotifier implements Notifier {
  readonly #toastError: ToastError
  #pending: PendingConfirmation | undefined
  readonly #subscribers = new Set<Subscriber>()

  constructor(toastError: ToastError = (message) => toast.error(message, {duration: 5000})) {
    this.#toastError = toastError
  }

  subscribe = (subscriber: Subscriber) => {
    this.#subscribers.add(subscriber)
    return () => {
      this.#subscribers.delete(subscriber)
    }
  }

  getSnapshot = () => this.#pending

  async showNotification({message}: Notification) {
    this.#toastError(message)
  }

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
