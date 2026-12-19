import {QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {RouterProvider} from '@tanstack/react-router'
import {Toaster} from '@/components/ui/sonner'
import {OrdersApiContext} from '@/orders/data-access/queries'
import {type OrdersApiClient, ordersApi} from '@/orders/data-access/orders-api'
import {ConfirmationDialogHost} from '@/shared/ConfirmationDialog'
import type {AppRouter} from '@/router'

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
  <OrdersApiContext.Provider value={api}>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <ConfirmationDialogHost />
      <Toaster />
    </QueryClientProvider>
  </OrdersApiContext.Provider>
)
