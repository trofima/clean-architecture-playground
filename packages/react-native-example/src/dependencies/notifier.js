import {Alert, Platform} from 'react-native'

export class Notifier {
  constructor({onNotify}) {
    this.#onNotify = onNotify
  }

  async showNotification({type, message}) {
    this.#onNotify?.({type, message})
  }

  confirm(message, {type} = {}) {
    if (Platform.OS === 'web') return Promise.resolve(window.confirm(message))

    return new Promise((resolve) => {
      Alert.alert(
        message,
        '',
        [
          {text: 'Cancel', style: 'cancel', onPress: () => resolve(false)},
          {
            text: 'Confirm',
            style: type === 'danger' || type === 'warning' ? 'destructive' : 'default',
            onPress: () => resolve(true),
          },
        ],
        {cancelable: true, onDismiss: () => resolve(false)},
      )
    })
  }

  #onNotify
}
