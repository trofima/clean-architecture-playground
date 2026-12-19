import {createTheme, MantineProvider} from '@mantine/core'
import {Notifications} from '@mantine/notifications'
import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {RouterProvider} from '@tanstack/react-router'
import {OrdersApiContext} from '@/orders/data-access/queries'
import {type OrdersApiClient, ordersApi} from '@/orders/data-access/orders-api'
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
        retry: false,
        refetchOnWindowFocus: false,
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
