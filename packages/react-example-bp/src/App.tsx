import {createTheme, MantineProvider} from '@mantine/core'
import {Notifications} from '@mantine/notifications'
import {type QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {RouterProvider} from '@tanstack/react-router'
import {ConfirmationDialog} from '@/shared/ConfirmationDialog'
import type {AppRouter} from '@/router'

const theme = createTheme({
  primaryColor: 'cyan',
  fontFamily: '\'Geist\', \'Inter\', ui-sans-serif, system-ui, -apple-system, sans-serif',
  defaultRadius: 'md',
})

export interface AppProps {
  router: AppRouter
  queryClient: QueryClient
}

export const App = ({router, queryClient}: AppProps) => (
  <MantineProvider theme={theme}>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <ConfirmationDialog />
      <Notifications position="bottom-right" />
    </QueryClientProvider>
  </MantineProvider>
)
