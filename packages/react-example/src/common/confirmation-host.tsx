import {useSyncExternalStore} from 'react'
import {Box, Button, Group, Modal, Stack, Text} from '@mantine/core'
import type {ReactPrompter} from '@/dependencies/prompter'

export const ConfirmationHost = ({prompter}: {prompter: ReactPrompter}) => {
  const pending = useSyncExternalStore(prompter.subscribe, prompter.getSnapshot)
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
