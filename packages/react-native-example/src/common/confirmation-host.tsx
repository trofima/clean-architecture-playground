import {useSyncExternalStore} from 'react'
import {Button, Dialog, Portal, Text, useTheme} from 'react-native-paper'
import type {PaperPrompter} from '@/dependencies/prompter'

export const ConfirmationHost = ({prompter}: {prompter: PaperPrompter}) => {
  const theme = useTheme()
  const pending = useSyncExternalStore(
    prompter.subscribe,
    prompter.getSnapshot,
  )

  if (!pending) return null

  const isDanger = pending.type === 'danger'

  return (
    <Portal>
      <Dialog visible onDismiss={() => pending.resolve(false)}>
        <Dialog.Title>{isDanger ? 'Remove order?' : 'Discard changes?'}</Dialog.Title>
        <Dialog.Content>
          <Text variant="bodyMedium">{pending.message}</Text>
        </Dialog.Content>
        <Dialog.Actions>
          <Button onPress={() => pending.resolve(false)}>Cancel</Button>
          <Button
            mode="contained"
            buttonColor={isDanger ? theme.colors.error : theme.colors.primary}
            onPress={() => pending.resolve(true)}
          >
            {isDanger ? 'Remove' : 'Discard'}
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  )
}
