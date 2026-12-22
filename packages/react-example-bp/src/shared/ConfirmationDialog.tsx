import {Box, Button, Group, Modal, Stack, Text} from '@mantine/core'
import {type ConfirmationType, useConfirmationStore} from './confirmation-store'

// How the confirm button of each type of confirmation looks
const colors: Record<ConfirmationType, string> = {
  warning: 'dark',
  danger: 'red',
}

export const ConfirmationDialog = () => {
  const confirmation = useConfirmationStore((state) => state.pending)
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
              color={colors[confirmation.type]}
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
