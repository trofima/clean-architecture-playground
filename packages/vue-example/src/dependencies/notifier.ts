import {shallowRef, type ShallowRef} from 'vue'
import type {ConfirmationOptions, Notification, Notifier} from '@clean-architecture-playground/core'
import {toast} from 'vue-sonner'

export interface PendingConfirmation {
  message: string
  type: ConfirmationOptions['type']
  resolve: (confirmed: boolean) => void
}

export type ToastError = (message: string) => unknown

export class VueNotifier implements Notifier {
  readonly #toastError: ToastError
  readonly pending: ShallowRef<PendingConfirmation | undefined> = shallowRef(undefined)

  constructor(toastError: ToastError = (message) => toast.error(message, {duration: 5000})) {
    this.#toastError = toastError
  }

  async showNotification({message}: Notification) {
    this.#toastError(message)
  }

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
