// Implements the core Notifier: core decides when to tell the user and what to say, this decides how it looks.
// Notifications are shown for a while (or until dismissed) as toasts, by the notifications component.
export class AppNotifier {
  constructor({displayTime = 5000} = {}) {
    this.#displayTime = displayTime
  }

  get notifications() {
    return this.#notifications
  }

  // Does not wait for the user to read it: unlike an alert, a toast does not block the page
  async notify({type, message}) {
    const id = ++this.#lastId
    this.#notifications = [...this.#notifications, {id, type, message}]
    setTimeout(() => this.dismiss(id), this.#displayTime)
  }

  dismiss(id) {
    this.#notifications = this.#notifications.filter((notification) => notification.id !== id)
  }

  #displayTime
  #lastId = 0
  #notifications = $state.raw([])
}
