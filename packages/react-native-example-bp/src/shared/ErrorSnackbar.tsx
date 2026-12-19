import {Portal, Snackbar, useTheme} from 'react-native-paper'
import {useUiStore} from './confirmation-store'

export const ErrorSnackbarHost = () => {
  const theme = useTheme()
  const snackbar = useUiStore((state) => state.snackbar)
  const dismiss = useUiStore((state) => state.dismissSnackbar)

  if (!snackbar) return null

  return (
    <Portal>
      <Snackbar
        key={snackbar.id}
        visible
        duration={5000}
        onDismiss={dismiss}
        style={{backgroundColor: theme.colors.error}}
        action={{
          label: 'Dismiss',
          textColor: theme.colors.onError,
          onPress: dismiss,
        }}
      >
        {snackbar.message}
      </Snackbar>
    </Portal>
  )
}
