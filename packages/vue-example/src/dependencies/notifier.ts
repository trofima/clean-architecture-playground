import type {Notification, Notifier} from '@clean-architecture-playground/core'
import ToastEventBus from 'primevue/toasteventbus'

export type ToastError = (message: string) => unknown

const showErrorToast: ToastError = (message) => {
  ToastEventBus.emit('add', {severity: 'error', summary: 'Error', detail: message, life: 5000})
}

export class VueNotifier implements Notifier {
  readonly #toastError: ToastError

  constructor(toastError: ToastError = showErrorToast) {
    this.#toastError = toastError
  }

  async notify({message}: Notification) {
    this.#toastError(message)
  }
}
