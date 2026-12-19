import ToastEventBus from 'primevue/toasteventbus'

export const notifyError = (message: string) => {
  ToastEventBus.emit('add', {severity: 'error', summary: 'Error', detail: message, life: 5000})
}
