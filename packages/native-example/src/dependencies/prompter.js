import {html, render} from 'lit'

const confirmationVariants = {warning: 'warning', danger: 'danger'}

// Implements the core Prompter with Web Awesome: confirmations are a dialog, rendered once into the given container
export class AppPrompter {
  constructor(container) {
    const fragment = new DocumentFragment()
    render(html`
      <wa-dialog label="Please confirm">
        <span class="message"></span>
        <wa-button slot="footer" appearance="outlined" data-dialog="close">Cancel</wa-button>
        <wa-button slot="footer" data-dialog="close" autofocus>Confirm</wa-button>
      </wa-dialog>
    `, fragment)
    this.#dialog = fragment.querySelector('wa-dialog')
    this.#message = this.#dialog.querySelector('.message')
    this.#confirmButton = this.#dialog.querySelector('[autofocus]')
    container.append(fragment)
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

  #dialog
  #message
  #confirmButton
}
