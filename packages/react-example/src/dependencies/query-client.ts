import {QueryClient} from '@tanstack/query-core'

// TanStack Query lives behind the stores: core still just awaits OrderStore and UserStore,
// while the stores get caching and retries from the query cache.
// Only query-core is used: the cache is plain JS, React never sees it, core stays the owner of the state.
export const makeQueryClient = ({retryDelay}: {retryDelay?: number} = {}) => new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      // Retry only when the backend could not be reached: its own answers (404, validation) would not change
      retry: (failureCount, error) => failureCount < 2 && (error as {code?: string}).code === 'unreachable',
      retryDelay,
    },
  },
})
