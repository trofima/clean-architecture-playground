import {useSyncExternalStore} from 'react'
import {Portal, Snackbar, useTheme} from 'react-native-paper'
import type {PaperNotifier} from '@/dependencies/notifier'

export const ErrorSnackbar = ({notifier}: {notifier: PaperNotifier}) => {
  const theme = useTheme()
  const notification = useSyncExternalStore(
    notifier.subscribeNotification,
    notifier.getNotificationSnapshot,
  )

  if (!notification) return null

  return (
    <Portal>
      <Snackbar
        key={notification.id}
        visible
        duration={5000}
        onDismiss={notifier.dismissNotification}
        style={{backgroundColor: theme.colors.error}}
        action={{
          label: 'Dismiss',
          textColor: theme.colors.onError,
          onPress: notifier.dismissNotification,
        }}
      >
        {notification.message}
      </Snackbar>
    </Portal>
  )
}
