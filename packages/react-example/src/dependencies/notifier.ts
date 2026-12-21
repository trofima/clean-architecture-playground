import type {Notification, Notifier} from '@clean-architecture-playground/core'
import {notifications} from '@mantine/notifications'

// How each type of notification looks
const colors: Record<Notification['type'], string> = {
  error: 'red',
}

// Core decides when to notify the user, and what to say: this decides how it looks, as a Mantine notification
export class ReactNotifier implements Notifier {
  async notify({type, message}: Notification) {
    notifications.show({color: colors[type], message, autoClose: 5000})
  }
}
