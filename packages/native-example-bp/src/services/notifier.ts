import {LitElement, css, html} from 'lit'
import {customElement, query, state} from 'lit/decorators.js'
import type WaButton from '@awesome.me/webawesome/dist/components/button/button.js'
import type WaToast from '@awesome.me/webawesome/dist/components/toast/toast.js'

export type ConfirmVariant = 'warning' | 'danger'

export interface Notifier {
  showError(message: string): Promise<void>
  confirm(message: string, options: {variant: ConfirmVariant}): Promise<boolean>
}

interface Question {
  message: string
  variant: ConfirmVariant
}

// Errors pop up as toasts; questions are asked in a dialog, one at a time
@customElement('app-notifier')
export class AppNotifier extends LitElement implements Notifier {
  static override styles = css`
    :host {
      display: contents;
    }
  `

  // The last question stays shown while the dialog animates closed
  @state() private question?: Question
  @state() private open = false
  @query('wa-toast') private toast!: WaToast
  @query('wa-button[data-confirm]') private confirmButton!: WaButton
  #answer?: (confirmed: boolean) => void
  #queue: Promise<unknown> = Promise.resolve()
  #closed: Promise<unknown> = Promise.resolve()

  async showError(message: string) {
    await this.updateComplete
    await this.toast.create(message, {variant: 'danger'})
  }

  confirm(message: string, {variant}: {variant: ConfirmVariant}): Promise<boolean> {
    const asked = this.#queue.then(() => new Promise<boolean>((answer) => {
      this.#answer = answer
      this.question = {message, variant}
      this.open = true
    }))
    // The next question waits until the dialog has closed: it can't reopen while closing
    this.#queue = asked.then(() => this.#closed)
    return asked
  }

  override render() {
    return html`
      <wa-toast></wa-toast>
      <wa-dialog label="Please confirm" .open=${this.open} @wa-hide=${this.#handleHide}>
        <span class="message">${this.question?.message}</span>
        <wa-button slot="footer" appearance="outlined" data-dialog="close">Cancel</wa-button>
        <wa-button slot="footer" variant=${this.question?.variant ?? 'brand'} data-dialog="close" data-confirm autofocus>
          Confirm
        </wa-button>
      </wa-dialog>
    `
  }

  // Every way of closing (buttons, Escape, the close button) tells its source: only Confirm confirms
  #handleHide = (event: Event) => {
    const dialog = event.currentTarget as HTMLElement
    if (event.target !== dialog || !this.#answer) return
    const source = (event as CustomEvent<{source?: Element} | undefined>).detail?.source
    this.#closed = new Promise((resolve) => dialog.addEventListener('wa-after-hide', resolve, {once: true}))
    this.#answer(source === this.confirmButton)
    this.#answer = undefined
    this.open = false
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'app-notifier': AppNotifier
  }
}
