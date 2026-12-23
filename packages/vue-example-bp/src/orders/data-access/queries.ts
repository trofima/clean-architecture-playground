import {getCurrentScope, inject, type InjectionKey, type MaybeRefOrGetter, toValue} from 'vue'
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
type OrderPages = InfiniteData<Page<OrderSummary>, {offset: number, limit: number}>

export const orderKeys = {
  all: ['orders'] as const,
  list: () => [...orderKeys.all, 'list'] as const,
  detail: (id: string) => [...orderKeys.all, 'detail', id] as const,
}

export const ORDERS_API: InjectionKey<OrdersApiClient> = Symbol('ORDERS_API')

export const useOrdersApi = () => inject(ORDERS_API, ordersApi)

export const useOrdersListQuery = () => {
  const api = useOrdersApi()
  const client = useQueryClient()
  const query = useInfiniteQuery({
    queryKey: orderKeys.list(),
    initialPageParam: {offset: 0, limit: PAGE_SIZE},
    staleTime: Infinity,
    networkMode: 'always',
    retry: false,
    queryFn: ({pageParam, signal}) => api.listOrders(pageParam, signal),
    getNextPageParam: (lastPage, allPages) => {
      const loaded = allPages.reduce((sum, page) => sum + page.list.length, 0)
      return loaded < lastPage.total ? {offset: loaded, limit: PAGE_SIZE} : undefined
    },
  })

  // Refetch the visible range in one request, including after a deletion.
  const refresh = () => {
    const pages = query.data.value?.pages
    if (pages?.length) {
      const list = pages.flatMap(page => page.list)
      client.setQueryData<OrderPages>(orderKeys.list(), {
        pageParams: [{offset: 0, limit: Math.max(PAGE_SIZE, list.length)}],
        pages: [{total: pages.at(-1)!.total, list}],
      })
    }
    return query.refetch()
  }

  return {...query, refresh}
}

export const useOrderQuery = (id: MaybeRefOrGetter<string>) => {
  const api = useOrdersApi()

  return useQuery({
    queryKey: ['orders', 'detail', id] as const,
    retry: false,
    gcTime: 0,
    networkMode: 'always',
    refetchOnReconnect: false,
    queryFn: ({signal}) => api.getOrder(toValue(id), signal),
  })
}

export const useSaveOrderMutation = () => {
  const editor = getCurrentScope()
  const api = useOrdersApi()
  const queryClient = useQueryClient()
  const uiStore = useUiStore()

  return useMutation({
    networkMode: 'always',
    mutationFn: (order: Order) => api.saveOrder(order),
    onSuccess: (saved) => {
      // A reopened editor may already have its own draft when this save completes.
      if (editor?.active) queryClient.setQueryData<Order>(orderKeys.detail(saved.id), saved)
      if (uiStore.isRemoving(saved.id)) return
      queryClient.setQueryData<OrderPages>(orderKeys.list(), (current) => {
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
    networkMode: 'always',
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
      queryClient.setQueryData<OrderPages>(orderKeys.list(), (current) => {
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
