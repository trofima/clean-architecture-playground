import {useSyncExternalStore} from 'react'
import {Box, Button, Group, Modal, Stack, Text} from '@mantine/core'
import type {ReactPrompter} from '@/dependencies/prompter'

export const ConfirmationHost = ({prompter}: {prompter: ReactPrompter}) => {
  const confirmation = useSyncExternalStore(prompter.subscribe, prompter.getSnapshot)
  if (!confirmation) return null

  return (
    <Modal
      opened
      centered
      size="sm"
      withCloseButton={false}
      onClose={() => confirmation.resolve(false)}
    >
      <Box role="alertdialog" aria-label={confirmation.message}>
        <Stack gap="md">
          <Text fw={600} size="md">{confirmation.message}</Text>
          <Group justify="flex-end" gap="xs">
            <Button variant="default" onClick={() => confirmation.resolve(false)}>Cancel</Button>
            <Button
              color={confirmation.color}
              autoFocus
              onClick={() => confirmation.resolve(true)}
            >
              Confirm
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  )
}
