import {notifications} from '@mantine/notifications'

export const notifyError = (message: string) => {
  notifications.show({color: 'red', message, autoClose: 5000})
}
