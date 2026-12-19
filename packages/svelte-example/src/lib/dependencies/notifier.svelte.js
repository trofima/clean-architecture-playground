// Implements the core Notifier: core decides when to tell or ask the user and what to say, this decides how it looks.
// Notifications are shown for a while (or until dismissed) as toasts, by the notifications component.
// A confirmation is the question waiting for an answer, which the confirmation dialog shows while there is one, and answers.
export class AppNotifier {
  constructor({displayTime = 5000} = {}) {
    this.#displayTime = displayTime
  }

  get notifications() {
    return this.#notifications
  }

  get confirmation() {
    return this.#confirmation
  }

  // Does not wait for the user to read it: unlike an alert, a toast does not block the page
  async showNotification({type, message}) {
    const id = ++this.#lastId
    this.#notifications = [...this.#notifications, {id, type, message}]
    setTimeout(() => this.dismiss(id), this.#displayTime)
  }

  dismiss(id) {
    this.#notifications = this.#notifications.filter((notification) => notification.id !== id)
  }

  confirm(message, {type}) {
    // Core asks one thing at a time: a question left unanswered is taken as not confirmed
    this.#answer?.(false)
    return new Promise((resolve) => {
      this.#answer = resolve
      this.#confirmation = {message, type}
    })
  }

  answer(confirmed) {
    this.#answer?.(confirmed)
    this.#answer = undefined
    this.#confirmation = undefined
  }

  #displayTime
  #lastId = 0
  #notifications = $state.raw([])
  #answer
  #confirmation = $state.raw()
}
