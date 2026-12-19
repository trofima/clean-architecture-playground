export interface Toast {
  id: number
  type: 'error'
  message: string
}

// The notifications shown as toasts: each for a while, or until dismissed
export class Toasts {
  items = $state.raw<Toast[]>([])
  #displayTime: number
  #lastId = 0

  constructor({displayTime = 5000} = {}) {
    this.#displayTime = displayTime
  }

  error(message: string) {
    const id = ++this.#lastId
    this.items = [...this.items, {id, type: 'error', message}]
    setTimeout(() => this.dismiss(id), this.#displayTime)
  }

  dismiss(id: number) {
    this.items = this.items.filter((toast) => toast.id !== id)
  }
}
