import {QueryClient} from '@tanstack/react-query'
import {isUnreachable} from '@/orders/data-access/orders-api'

export const makeQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        // Cached data is fresh for a minute; the list sets its own
        staleTime: 60_000,
        // Retry only when the backend could not be reached: its own answers (not found, validation) would not change
        retry: (failureCount, error) => failureCount < 2 && isUnreachable(error),
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      },
    },
  })
