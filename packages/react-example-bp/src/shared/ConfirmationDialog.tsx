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
import {useUiStore} from './confirmation-store'

export const ConfirmationDialogHost = () => {
  const pending = useUiStore((state) => state.pending)
  const answer = useUiStore((state) => state.answer)

  if (!pending) return null

  return (
    <AlertDialog open onOpenChange={(nextOpen) => {
      if (!nextOpen) answer(false)
    }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{pending.title}</AlertDialogTitle>
          <AlertDialogDescription>{pending.message}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel asChild>
            <Button variant="outline" onClick={() => answer(false)}>Cancel</Button>
          </AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button
              variant={pending.tone === 'danger' ? 'destructive' : 'default'}
              autoFocus
              onClick={() => answer(true)}
            >
              {pending.confirmLabel}
            </Button>
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
