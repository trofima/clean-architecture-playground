import {Suspense, lazy, useSyncExternalStore} from 'react'
import type {ReactNotifier} from '@/dependencies/notifier'

const LazyConfirmationDialog = lazy(() =>
  import('./confirmation-dialog').then((module) => ({default: module.ConfirmationDialog})),
)

export const ConfirmationHost = ({notifier}: {notifier: ReactNotifier}) => {
  const pending = useSyncExternalStore(notifier.subscribe, notifier.getSnapshot)
  if (!pending) return null

  return (
    <Suspense fallback={null}>
      <LazyConfirmationDialog
        open
        message={pending.message}
        type={pending.type}
        onConfirm={() => pending.resolve(true)}
        onCancel={() => pending.resolve(false)}
      />
    </Suspense>
  )
}
