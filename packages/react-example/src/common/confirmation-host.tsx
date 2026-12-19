import {useSyncExternalStore} from 'react'
import {Box, Button, Group, Modal, Stack, Text} from '@mantine/core'
import type {ReactNotifier} from '@/dependencies/notifier'

export const ConfirmationHost = ({notifier}: {notifier: ReactNotifier}) => {
  const pending = useSyncExternalStore(notifier.subscribe, notifier.getSnapshot)
  if (!pending) return null

  return (
    <Modal
      opened
      centered
      size="sm"
      withCloseButton={false}
      onClose={() => pending.resolve(false)}
    >
      <Box role="alertdialog" aria-label={pending.message}>
        <Stack gap="md">
          <Text fw={600} size="md">{pending.message}</Text>
          <Group justify="flex-end" gap="xs">
            <Button variant="default" onClick={() => pending.resolve(false)}>Cancel</Button>
            <Button
              color={pending.type === 'danger' ? 'red' : 'dark'}
              autoFocus
              onClick={() => pending.resolve(true)}
            >
              Confirm
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  )
}
