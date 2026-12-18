import {html, render} from 'lit'

const notificationVariants = {error: 'danger'}
const confirmationVariants = {warning: 'warning', danger: 'danger'}

// Implements the core Notifier with Web Awesome: notifications are toasts, confirmations are a dialog.
// Both are rendered once into the given container
export class AppNotifier {
  constructor(container) {
    render(html`
      <wa-toast></wa-toast>
      <wa-dialog label="Please confirm">
        <span class="message"></span>
        <wa-button slot="footer" appearance="outlined" data-dialog="close">Cancel</wa-button>
        <wa-button slot="footer" data-dialog="close" autofocus>Confirm</wa-button>
      </wa-dialog>
    `, container)
    this.#toast = container.querySelector('wa-toast')
    this.#dialog = container.querySelector('wa-dialog')
    this.#message = this.#dialog.querySelector('.message')
    this.#confirmButton = this.#dialog.querySelector('[autofocus]')
  }

  async showNotification({type, message}) {
    await this.#toast.create(message, {variant: notificationVariants[type]})
  }

  // Every way of closing the dialog (buttons, Escape, the close button) reports its source: only Confirm confirms
  confirm(message, {type}) {
    this.#message.textContent = message
    this.#confirmButton.variant = confirmationVariants[type]
    this.#dialog.open = true
    return new Promise((resolve) => this.#dialog.addEventListener(
      'wa-hide',
      ({detail}) => resolve(detail.source === this.#confirmButton),
      {once: true},
    ))
  }

  #toast
  #dialog
  #message
  #confirmButton
}
