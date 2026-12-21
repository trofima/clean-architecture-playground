import {createTheme, MantineProvider} from '@mantine/core'
import {Notifications} from '@mantine/notifications'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {RouterProvider} from '@tanstack/react-router'
import {OrdersApiContext} from '@/orders/data-access/queries'
import {type OrdersApiClient, ordersApi, UnreachableError} from '@/orders/data-access/orders-api'
import {ConfirmationDialogHost} from '@/shared/ConfirmationDialog'
import type {AppRouter} from '@/router'

const theme = createTheme({
  primaryColor: 'cyan',
  fontFamily: '\'Geist\', \'Inter\', ui-sans-serif, system-ui, -apple-system, sans-serif',
  defaultRadius: 'md',
})

export const makeQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        // Cached data is fresh for a minute; the list sets its own
        staleTime: 60_000,
        // Retry only when the backend could not be reached: its own answers (not found, validation) would not change
        retry: (failureCount, error) => failureCount < 2 && error instanceof UnreachableError,
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      },
    },
  })

export interface AppProps {
  router: AppRouter
  queryClient?: QueryClient
  api?: OrdersApiClient
}

export const App = ({router, queryClient = makeQueryClient(), api = ordersApi}: AppProps) => (
  <MantineProvider theme={theme}>
    <OrdersApiContext.Provider value={api}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
        <ConfirmationDialogHost />
        <Notifications position="bottom-right" />
      </QueryClientProvider>
    </OrdersApiContext.Provider>
  </MantineProvider>
)
