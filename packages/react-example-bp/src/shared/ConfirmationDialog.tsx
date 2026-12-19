import {Box, Button, Group, Modal, Stack, Text} from '@mantine/core'
import {useUiStore} from './confirmation-store'

export const ConfirmationDialogHost = () => {
  const pending = useUiStore((state) => state.pending)
  const answer = useUiStore((state) => state.answer)

  if (!pending) return null

  return (
    <Modal
      opened
      centered
      size="sm"
      withCloseButton={false}
      onClose={() => answer(false)}
    >
      <Box role="alertdialog" aria-label={pending.title}>
        <Stack gap="sm">
          <Text fw={600} size="md">{pending.title}</Text>
          <Text size="sm" c="dimmed">{pending.message}</Text>
          <Group justify="flex-end" gap="xs" mt="xs">
            <Button variant="default" onClick={() => answer(false)}>Cancel</Button>
            <Button
              color={pending.tone === 'danger' ? 'red' : 'dark'}
              autoFocus
              onClick={() => answer(true)}
            >
              {pending.confirmLabel}
            </Button>
          </Group>
        </Stack>
      </Box>
    </Modal>
  )
}
