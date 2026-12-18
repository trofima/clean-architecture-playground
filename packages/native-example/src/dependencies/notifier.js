import {html, render} from 'lit'

const notificationVariants = {error: 'danger'}
const confirmationVariants = {warning: 'warning', danger: 'danger'}

// Implements the core Notifier with Web Awesome: notifications are toasts, confirmations are dialogs.
// Both are mounted into the given container
export class AppNotifier {
  constructor(container) {
    this.#container = container
  }

  async showNotification({type, message}) {
    await this.#toast().create(message, {variant: notificationVariants[type]})
  }

  confirm(message, {type}) {
    const host = this.#container.appendChild(document.createElement('div'))
    return new Promise((resolve) => render(confirmDialog({
      message,
      variant: confirmationVariants[type],
      onClose: resolve,
      onClosed: () => host.remove(),
    }), host))
  }

  #toast() {
    let toast = this.#container.querySelector(':scope > wa-toast')
    if (!toast) {
      toast = document.createElement('wa-toast')
      this.#container.append(toast)
    }
    return toast
  }

  #container
}

// Every way of closing the dialog (buttons, Escape, the close button) reports its source: only Confirm confirms
const confirmDialog = ({message, variant, onClose, onClosed}) => html`
  <wa-dialog
    label="Please confirm"
    open
    @wa-hide=${({detail}) => onClose(detail.source.hasAttribute('data-confirm'))}
    @wa-after-hide=${onClosed}
  >
    ${message}
    <wa-button slot="footer" appearance="outlined" data-dialog="close">Cancel</wa-button>
    <wa-button slot="footer" variant=${variant} data-dialog="close" data-confirm>Confirm</wa-button>
  </wa-dialog>
`
