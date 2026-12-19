import type {ConfirmationOptions} from '@clean-architecture-playground/core'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {Button} from '@/components/ui/button'

export interface ConfirmationDialogProps {
  open: boolean
  message: string
  type: ConfirmationOptions['type']
  onConfirm: () => void
  onCancel: () => void
}

export const ConfirmationDialog = ({open, message, type, onConfirm, onCancel}: ConfirmationDialogProps) => (
  <AlertDialog open={open} onOpenChange={(nextOpen) => {
    if (!nextOpen) onCancel()
  }}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{message}</AlertDialogTitle>
        <AlertDialogDescription className="sr-only">
          Confirm or cancel this action.
        </AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel asChild>
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
        </AlertDialogCancel>
        <AlertDialogAction asChild>
          <Button
            variant={type === 'danger' ? 'destructive' : 'default'}
            autoFocus
            onClick={onConfirm}
          >
            Confirm
          </Button>
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
)
