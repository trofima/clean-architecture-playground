import {Button, Dialog, Portal, Text, useTheme} from 'react-native-paper'
import {useUiStore} from './confirmation-store'

export const ConfirmationDialogHost = () => {
  const theme = useTheme()
  const pending = useUiStore((state) => state.pending)
  const answer = useUiStore((state) => state.answer)

  if (!pending) return null

  return (
    <Portal>
      <Dialog visible onDismiss={() => answer(false)}>
        <Dialog.Title>{pending.title}</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyMedium">{pending.message}</Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={() => answer(false)}>Cancel</Button>
          <Button
            mode="contained"
            buttonColor={pending.tone === 'danger' ? theme.colors.error : theme.colors.primary}
            onPress={() => answer(true)}
          >
            {pending.confirmLabel}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  )
}
