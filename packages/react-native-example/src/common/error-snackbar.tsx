import {useSyncExternalStore} from 'react'
import {Portal, Snackbar, useTheme} from 'react-native-paper'
import type {PaperNotifier} from '@/dependencies/notifier'

export const ErrorSnackbar = ({notifier}: {notifier: PaperNotifier}) => {
  const theme = useTheme()
  const notification = useSyncExternalStore(
    notifier.subscribe,
    notifier.getSnapshot,
  )

  if (!notification) return null

  return (
    <Portal>
      <Snackbar
        key={notification.id}
        visible
        duration={5000}
        onDismiss={notifier.dismiss}
        style={{backgroundColor: theme.colors.error}}
        action={{
          label: 'Dismiss',
          textColor: theme.colors.onError,
          onPress: notifier.dismiss,
        }}
      >
        {notification.message}
      </Snackbar>
    </Portal>
  )
}
