import {
  type InfiniteData,
  type Mutation,
  type QueryClient,
  infiniteQueryOptions,
  queryOptions,
  useInfiniteQuery,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import {notifyError} from '@/shared/notifications'
import {type OrderListPage, getOrder, getUser, listOrders, removeOrder, saveOrder} from './orders-api'

export const PAGE_SIZE = 10

export const orderKeys = {
  all: ['orders'] as const,
  list: () => [...orderKeys.all, 'list'] as const,
  detail: (id: string) => [...orderKeys.all, 'detail', id] as const,
  remove: () => [...orderKeys.all, 'remove'] as const,
}

export const userKeys = {
  detail: (id: string) => ['users', 'detail', id] as const,
}

// A list page as cached: when it was fetched tells a refreshed list from one that only grew
export interface CachedOrderListPage extends OrderListPage {
  fetchedAt: number
}

type OrderListData = InfiniteData<CachedOrderListPage>

export const userQuery = (id: string) => queryOptions({
  queryKey: userKeys.detail(id),
  queryFn: ({signal}) => getUser(id, signal),
})

// Loaded once and kept for the app's lifetime: the user loads more or refreshes it
export const orderListQuery = () => infiniteQueryOptions({
  queryKey: orderKeys.list(),
  initialPageParam: 0,
  staleTime: Infinity,
  gcTime: Infinity,
  queryFn: async ({pageParam, signal, client}): Promise<CachedOrderListPage> => {
    const page = await listOrders({offset: pageParam, limit: PAGE_SIZE}, signal)
    // The users come with the page: cached, opening one of its orders needs no user request
    page.users.forEach((user) => client.setQueryData(userKeys.detail(user.id), user))
    return {...page, fetchedAt: Date.now()}
  },
  getNextPageParam: (lastPage, allPages) => {
    const loaded = allPages.reduce((sum, page) => sum + page.list.length, 0)
    return loaded < lastPage.total ? loaded : undefined
  },
})

export const orderQuery = (id: string) => queryOptions({
  queryKey: orderKeys.detail(id),
  queryFn: ({signal, client}) => getOrder(id, (userId) => client.query(userQuery(userId)), signal),
})

export const useOrdersListQuery = () => useInfiniteQuery(orderListQuery())

export const useOrderQuery = (id: string) => {
  const query = useQuery(orderQuery(id))
  // An order cached longer than its staleTime is loaded anew, as when first opened: not shown while it refetches
  return query.isStale && query.isFetching ? {...query, data: undefined, isPending: true} : query
}

export const isListed = (queryClient: QueryClient, id: string) =>
  queryClient.getQueryData<OrderListData>(orderKeys.list())?.pages.some((page) => page.list.some((order) => order.id === id)) ?? false

interface Removal {
  id: string
  submittedAt: number
}

const toRemoval = ({state}: Mutation<unknown, Error, unknown>): Removal =>
  ({id: state.variables as string, submittedAt: state.submittedAt})

const removalFilters = {mutationKey: orderKeys.remove(), status: 'pending'} as const

// Removals still pending, but only those started since the list was last loaded from its start:
// a refreshed list shows its orders as they are, none being removed
const pendingRemovalIds = (removals: Removal[], list: OrderListData | undefined) => {
  const loadedAt = list?.pages[0]?.fetchedAt ?? 0
  return new Set(removals.filter(({submittedAt}) => submittedAt > loadedAt).map(({id}) => id))
}

export const useRemovingOrderIds = () => {
  const {data} = useOrdersListQuery()
  const removals = useMutationState({filters: removalFilters, select: toRemoval})
  return pendingRemovalIds(removals, data)
}

const isRemoving = (queryClient: QueryClient, id: string) => pendingRemovalIds(
  queryClient.getMutationCache().findAll(removalFilters).map(toRemoval),
  queryClient.getQueryData<OrderListData>(orderKeys.list()),
).has(id)

const updateListedOrders = (queryClient: QueryClient, update: (page: CachedOrderListPage) => CachedOrderListPage) =>
  queryClient.setQueryData<OrderListData>(orderKeys.list(), (current) => current && {
    ...current,
    pages: current.pages.map(update),
  })

export const useSaveOrderMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: saveOrder,
    onSuccess: (_, saved) => {
      queryClient.setQueryData(orderKeys.detail(saved.id), saved)
      // The list shows the saved statuses, unless the order is being removed from it
      if (!isListed(queryClient, saved.id) || isRemoving(queryClient, saved.id)) return
      updateListedOrders(queryClient, (page) => ({
        ...page,
        list: page.list.map((item) => item.id === saved.id
          ? {...item, paymentStatus: saved.paymentStatus, fulfillmentStatus: saved.fulfillmentStatus}
          : item),
      }))
    },
    onError: (failure) => notifyError(failure.message),
  })
}

export const useRemoveOrderMutation = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationKey: orderKeys.remove(),
    mutationFn: async (id: string) => {
      await removeOrder(id)
      return id
    },
    onSuccess: (removedId) => {
      queryClient.removeQueries({queryKey: orderKeys.detail(removedId), exact: true})
      if (!isListed(queryClient, removedId)) return
      updateListedOrders(queryClient, (page) => ({
        ...page,
        total: Math.max(0, page.total - 1),
        list: page.list.filter((order) => order.id !== removedId),
      }))
    },
    onError: (failure) => notifyError(failure.message),
  })
}
