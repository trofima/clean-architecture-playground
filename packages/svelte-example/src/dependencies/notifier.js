export class BrowserNotifier {
  async showNotification({type, message}) {
    window.alert(`${type}: ${message}`)
  }

  async confirm(message, {type: _}) {
    return window.confirm(message)
  }
}

export const notifier = new BrowserNotifier()
