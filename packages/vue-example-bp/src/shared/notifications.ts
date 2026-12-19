import {toast} from 'vue-sonner'

export const notifyError = (message: string) => {
  toast.error(message, {duration: 5000})
}
