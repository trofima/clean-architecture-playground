import {inject, type InjectionKey, type MaybeRefOrGetter, toValue} from 'vue'
import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/vue-query'
import {notifyError} from '@/shared/notifications'
import {useUiStore} from '@/shared/ui.store'
import type {Order, OrderSummary, Page} from './order'
import {type OrdersApiClient, ordersApi, toApiError} from './orders-api'

export const PAGE_SIZE = 10

export const orderKeys = {
  all: ['orders'] as const,
  list: () => [...orderKeys.all, 'list'] as const,
  detail: (id: string) => [...orderKeys.all, 'detail', id] as const,
}

export const ORDERS_API: InjectionKey<OrdersApiClient> = Symbol('ORDERS_API')

export const useOrdersApi = () => inject(ORDERS_API, ordersApi)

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

export const useOrderQuery = (id: MaybeRefOrGetter<string>) => {
  const api = useOrdersApi()

  return useQuery({
    queryKey: ['orders', 'detail', id] as const,
    retry: false,
    queryFn: ({signal}) => api.getOrder(toValue(id), signal),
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
  const uiStore = useUiStore()

  return useMutation({
    mutationFn: async (id: string) => {
      uiStore.markRemoving(id)
      try {
        await api.removeOrder(id)
        return id
      } finally {
        uiStore.unmarkRemoving(id)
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
