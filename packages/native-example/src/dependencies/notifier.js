import {html, render} from 'lit'

const notificationVariants = {error: 'danger'}

// Implements the core Notifier with Web Awesome: notifications are toasts, rendered once into the given container
export class AppNotifier {
  constructor(container) {
    const fragment = new DocumentFragment()
    render(html`<wa-toast></wa-toast>`, fragment)
    this.#toast = fragment.querySelector('wa-toast')
    container.append(fragment)
  }

  async notify({type, message}) {
    await this.#toast.create(message, {variant: notificationVariants[type]})
  }

  #toast
}
