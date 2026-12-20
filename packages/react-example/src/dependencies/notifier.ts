import type {Notification, Notifier} from '@clean-architecture-playground/core'
import {notifications} from '@mantine/notifications'

export type ToastError = (message: string) => unknown

// Core decides when to notify the user, and what to say: this decides how it looks.
// Errors show as Mantine notifications.
export class ReactNotifier implements Notifier {
  readonly #toastError: ToastError

  constructor(toastError: ToastError = (message) => notifications.show({color: 'red', message, autoClose: 5000})) {
    this.#toastError = toastError
  }

  async notify({message}: Notification) {
    this.#toastError(message)
  }
}
