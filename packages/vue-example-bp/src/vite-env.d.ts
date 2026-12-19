/// <reference types="vite/client" />

declare module '*.vue' {
  import type {DefineComponent} from 'vue'
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const component: DefineComponent<any, any, any>
  export default component
}

declare module 'primevue/toasteventbus' {
  import type {ToastMessageOptions} from 'primevue/toast'
  const ToastEventBus: {
    emit(type: 'add', message: ToastMessageOptions): void
    emit(type: 'remove', message: ToastMessageOptions): void
    emit(type: 'remove-group', group: string): void
    emit(type: 'remove-all-groups'): void
  }
  export default ToastEventBus
}
