import {RouterProvider} from '@tanstack/react-router'
import {AppContext, type AppDependencies} from '@/common/app-context'
import {ConfirmationHost} from '@/common/confirmation-host'
import {Toaster} from '@/components/ui/sonner'
import type {AppRouter} from '@/router'

export interface AppProps {
  dependencies: AppDependencies
  router: AppRouter
}

export const App = ({dependencies, router}: AppProps) => (
  <AppContext.Provider value={dependencies}>
    <RouterProvider router={router} />
    <ConfirmationHost notifier={dependencies.notifier} />
    <Toaster />
  </AppContext.Provider>
)
