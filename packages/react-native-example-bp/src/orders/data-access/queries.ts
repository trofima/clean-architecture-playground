import {createContext, useContext} from 'react'
import {
  type InfiniteData,
  QueryClient,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {notifyError, useUiStore} from '@/shared/confirmation-store'
import type {Order, OrderSummary, Page} from './order'
import {type OrdersApiClient, ordersApi, toApiError} from './orders-api'

export const PAGE_SIZE = 10

export const makeQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
      mutations: {
        retry: false,
      },
    },
  })

export const orderKeys = {
  all: ['orders'] as const,
  list: () => [...orderKeys.all, 'list'] as const,
  detail: (id: string) => [...orderKeys.all, 'detail', id] as const,
}

export const OrdersApiContext = createContext<OrdersApiClient>(ordersApi)

export const useOrdersApi = () => useContext(OrdersApiContext)

export const useOrdersListQuery = () => {
  const api = useOrdersApi()

  return useInfiniteQuery({
    queryKey: orderKeys.list(),
    initialPageParam: 0,
    staleTime: Infinity,
    gcTime: Infinity,
    retry: false,
    queryFn: ({pageParam, signal}) => api.listOrders({offset: pageParam, limit: PAGE_SIZE}, signal),
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, page) => sum + page.list.length, 0)
      return loaded < lastPage.total ? loaded : undefined
    },
  })
}

export const useOrderQuery = (id: string) => {
  const api = useOrdersApi()

  return useQuery({
    queryKey: orderKeys.detail(id),
    retry: false,
    queryFn: ({signal}) => api.getOrder(id, signal),
  })
}

export const useSaveOrderMutation = () => {
  const api = useOrdersApi()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (order: Order) => api.saveOrder(order),
    onSuccess: (saved) => {
      queryClient.setQueryData<Order>(orderKeys.detail(saved.id), saved)
      queryClient.setQueryData<InfiniteData<Page<OrderSummary>, number>>(orderKeys.list(), (current) => {
        if (!current) return current
        return {
          ...current,
          pages: current.pages.map((page) => ({
            ...page,
            list: page.list.map((item) =>
              item.id === saved.id
                ? {...item, paymentStatus: saved.paymentStatus, fulfillmentStatus: saved.fulfillmentStatus}
                : item,
            ),
          })),
        }
      })
    },
    onError: (failure) => {
      notifyError(toApiError(failure).message)
    },
  })
}

export const useRemoveOrderMutation = () => {
  const api = useOrdersApi()
  const queryClient = useQueryClient()
  const markRemoving = useUiStore((state) => state.markRemoving)
  const unmarkRemoving = useUiStore((state) => state.unmarkRemoving)

  return useMutation({
    mutationFn: async (id: string) => {
      markRemoving(id)
      try {
        await api.removeOrder(id)
        return id
      } finally {
        unmarkRemoving(id)
      }
    },
    onSuccess: (removedId) => {
      queryClient.removeQueries({queryKey: orderKeys.detail(removedId)})
      queryClient.setQueryData<InfiniteData<Page<OrderSummary>, number>>(orderKeys.list(), (current) => {
        if (!current) return current
        const existed = current.pages.some((page) => page.list.some((order) => order.id === removedId))
        if (!existed) return current
        return {
          ...current,
          pages: current.pages.map((page) => ({
            total: Math.max(0, page.total - 1),
            list: page.list.filter((order) => order.id !== removedId),
          })),
        }
      })
    },
    onError: (failure) => {
      notifyError(toApiError(failure).message)
    },
  })
}
