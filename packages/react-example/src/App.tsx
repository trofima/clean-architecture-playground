import {createTheme, MantineProvider} from '@mantine/core'
import {Notifications} from '@mantine/notifications'
import {RouterProvider} from '@tanstack/react-router'
import {AppContext, type AppDependencies} from '@/common/app-context'
import {ConfirmationHost} from '@/common/confirmation-host'
import type {AppRouter} from '@/router'

const theme = createTheme({
  primaryColor: 'cyan',
  fontFamily: '\'Geist\', \'Inter\', ui-sans-serif, system-ui, -apple-system, sans-serif',
  defaultRadius: 'md',
})

export interface AppProps {
  dependencies: AppDependencies
  router: AppRouter
}

export const App = ({dependencies, router}: AppProps) => (
  <MantineProvider theme={theme}>
    <AppContext.Provider value={dependencies}>
      <RouterProvider router={router} />
      <ConfirmationHost notifier={dependencies.notifier} />
      <Notifications position="bottom-right" />
    </AppContext.Provider>
  </MantineProvider>
)
