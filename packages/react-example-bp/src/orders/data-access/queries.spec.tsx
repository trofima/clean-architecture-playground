import type {ReactNode} from 'react'
import {type InfiniteData, QueryClient, QueryClientProvider} from '@tanstack/react-query'
import {notifications} from '@mantine/notifications'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'
import {renderHook} from 'vitest-browser-react'
import {useUiStore} from '@/shared/confirmation-store'
import {
  createDeferred,
  makeOrder,
  makeOrdersApi,
  makeOrderSummary,
  makePage,
  type MockOrdersApi,
} from '@/testing/fixtures'
import type {OrderSummary, Page} from './order'
import {HttpApiError, type OrdersApiClient} from './orders-api'
import {makeQueryClient} from '@/App'
import {
  orderKeys,
  OrdersApiContext,
  PAGE_SIZE,
  useOrderQuery,
  useOrdersListQuery,
  useRemoveOrderMutation,
  useSaveOrderMutation,
  userKeys,
} from './queries'

const makeTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {retry: false, refetchOnWindowFocus: false},
    },
  })

const makeWrapper = (api: MockOrdersApi, queryClient: QueryClient) =>
  ({children}: {children: ReactNode}) => (
    <OrdersApiContext.Provider value={api}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </OrdersApiContext.Provider>
  )

describe('orders queries & mutations', () => {
  beforeEach(() => {
    useUiStore.setState({pending: undefined, removingIds: []})
  })

  afterEach(() => {
    notifications.clean()
    vi.restoreAllMocks()
  })

  it('builds stable query keys', () => {
    expect(orderKeys.all).toEqual(['orders'])
    expect(orderKeys.list()).toEqual(['orders', 'list'])
    expect(orderKeys.detail('42')).toEqual(['orders', 'detail', '42'])
  })

  describe('useOrdersListQuery', () => {
    it('loads pages with PAGE_SIZE and stops once all orders are loaded', async () => {
      const api = makeOrdersApi({
        listOrders: vi.fn()
          .mockResolvedValueOnce(makePage(['1', '2'], 3))
          .mockResolvedValueOnce(makePage(['3'], 3)),
      })
      const queryClient = makeTestQueryClient()
      const {result} = await renderHook(() => useOrdersListQuery(), {
        wrapper: makeWrapper(api, queryClient),
      })

      await expect.poll(() => result.current.isSuccess).toBe(true)
      expect(api.listOrders).toHaveBeenCalledWith({offset: 0, limit: PAGE_SIZE}, expect.any(AbortSignal))
      expect(result.current.hasNextPage).toBe(true)

      await result.current.fetchNextPage()
      await expect.poll(() => result.current.data?.pages.length).toBe(2)
      expect(api.listOrders).toHaveBeenLastCalledWith({offset: 2, limit: PAGE_SIZE}, expect.any(AbortSignal))
      expect(result.current.hasNextPage).toBe(false)
    })
  })

  describe('useOrderQuery', () => {
    it('loads a single order by id', async () => {
      const order = makeOrder({id: '7'})
      const api = makeOrdersApi({getOrder: vi.fn().mockResolvedValue(order)})
      const queryClient = makeTestQueryClient()
      const {result} = await renderHook(() => useOrderQuery('7'), {
        wrapper: makeWrapper(api, queryClient),
      })

      await expect.poll(() => result.current.data).toEqual(order)
      expect(api.getOrder).toHaveBeenCalledWith('7', expect.any(AbortSignal), expect.any(Function))
    })

    it('takes the user of an order from the users a list page brought', async () => {
      const getOrder: OrdersApiClient['getOrder'] = async (id, _signal, getUser) => makeOrder({id, user: await getUser!('u1')})
      const api = makeOrdersApi({listOrders: vi.fn().mockResolvedValue(makePage(['1'])), getOrder})
      const queryClient = makeQueryClient()
      const wrapper = makeWrapper(api, queryClient)
      const list = await renderHook(() => useOrdersListQuery(), {wrapper})
      await expect.poll(() => list.result.current.isSuccess).toBe(true)

      const {result} = await renderHook(() => useOrderQuery('1'), {wrapper})

      await expect.poll(() => result.current.data?.user).toEqual(makePage(['1']).users[0])
      expect(queryClient.getQueryData(userKeys.detail('u1'))).toEqual(makePage(['1']).users[0])
      expect(api.getUser).not.toHaveBeenCalled()
    })

    it('serves a cached order without fetching it again for a minute', async () => {
      const api = makeOrdersApi()
      const wrapper = makeWrapper(api, makeQueryClient())
      const first = await renderHook(() => useOrderQuery('7'), {wrapper})
      await expect.poll(() => first.result.current.isSuccess).toBe(true)
      await first.unmount()

      const {result} = await renderHook(() => useOrderQuery('7'), {wrapper})

      expect(result.current.data).toEqual(makeOrder({id: '7'}))
      expect(api.getOrder).toHaveBeenCalledTimes(1)
    })

    it('loads an order cached longer than a minute anew, as pending, not showing the stale one', async () => {
      const refetched = createDeferred<ReturnType<typeof makeOrder>>()
      const api = makeOrdersApi({getOrder: vi.fn().mockReturnValue(refetched.promise)})
      const queryClient = makeQueryClient()
      queryClient.setQueryData(orderKeys.detail('7'), makeOrder({id: '7', sum: 1}), {updatedAt: Date.now() - 61_000})

      const {result} = await renderHook(() => useOrderQuery('7'), {wrapper: makeWrapper(api, queryClient)})

      expect(result.current.isPending).toBe(true)
      expect(result.current.data).toBeUndefined()
      refetched.resolve(makeOrder({id: '7', sum: 2}))
      await expect.poll(() => result.current.data?.sum).toBe(2)
    })
  })

  describe('useSaveOrderMutation', () => {
    it('updates detail cache and matching order summary in list cache without touching other items', async () => {
      const savedOrder = makeOrder({id: '1', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'})
      const api = makeOrdersApi({saveOrder: vi.fn().mockResolvedValue(savedOrder)})
      const queryClient = makeTestQueryClient()
      queryClient.setQueryData<InfiniteData<Page<OrderSummary>, number>>(orderKeys.list(), {
        pageParams: [0],
        pages: [{
          total: 2,
          list: [
            makeOrderSummary({id: '1', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
            makeOrderSummary({id: '2', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
          ],
        }],
      })

      const {result} = await renderHook(() => useSaveOrderMutation(), {
        wrapper: makeWrapper(api, queryClient),
      })

      await result.current.mutateAsync(savedOrder)

      expect(queryClient.getQueryData(orderKeys.detail('1'))).toEqual(savedOrder)
      const listData = queryClient.getQueryData<InfiniteData<Page<OrderSummary>, number>>(orderKeys.list())
      expect(listData?.pages[0]?.list[0]?.paymentStatus).toBe('paid')
      expect(listData?.pages[0]?.list[0]?.fulfillmentStatus).toBe('fulfilled')
      expect(listData?.pages[0]?.list[1]?.paymentStatus).toBe('unpaid')
    })

    it('succeeds cleanly when list cache is not populated yet', async () => {
      const savedOrder = makeOrder({id: '9', paymentStatus: 'paid'})
      const api = makeOrdersApi({saveOrder: vi.fn().mockResolvedValue(savedOrder)})
      const queryClient = makeTestQueryClient()

      const {result} = await renderHook(() => useSaveOrderMutation(), {
        wrapper: makeWrapper(api, queryClient),
      })

      await result.current.mutateAsync(savedOrder)

      expect(queryClient.getQueryData(orderKeys.detail('9'))).toEqual(savedOrder)
      expect(queryClient.getQueryData(orderKeys.list())).toBeUndefined()
    })

    it('notifies error when saving fails', async () => {
      const showSpy = vi.spyOn(notifications, 'show')
      const api = makeOrdersApi({
        saveOrder: vi.fn().mockRejectedValue(new HttpApiError('Conflict', 409)),
      })
      const queryClient = makeTestQueryClient()

      const {result} = await renderHook(() => useSaveOrderMutation(), {
        wrapper: makeWrapper(api, queryClient),
      })

      await expect(result.current.mutateAsync(makeOrder())).rejects.toThrow('Conflict')
      expect(showSpy).toHaveBeenCalledWith(expect.objectContaining({color: 'red', message: 'Conflict'}))
    })
  })

  describe('useRemoveOrderMutation', () => {
    it('marks order as removing while pending, clears detail cache, and removes it from list cache', async () => {
      const pending = createDeferred<void>()
      const api = makeOrdersApi({removeOrder: vi.fn().mockReturnValue(pending.promise)})
      const queryClient = makeTestQueryClient()
      queryClient.setQueryData(orderKeys.detail('1'), makeOrder({id: '1'}))
      queryClient.setQueryData<InfiniteData<Page<OrderSummary>, number>>(orderKeys.list(), {
        pageParams: [0],
        pages: [{
          total: 2,
          list: [makeOrderSummary({id: '1'}), makeOrderSummary({id: '2'})],
        }],
      })

      const {result} = await renderHook(() => useRemoveOrderMutation(), {
        wrapper: makeWrapper(api, queryClient),
      })

      const removal = result.current.mutateAsync('1')
      await expect.poll(() => useUiStore.getState().removingIds).toEqual(['1'])

      pending.resolve(undefined)
      await removal

      expect(useUiStore.getState().removingIds).toEqual([])
      expect(queryClient.getQueryData(orderKeys.detail('1'))).toBeUndefined()
      const listData = queryClient.getQueryData<InfiniteData<Page<OrderSummary>, number>>(orderKeys.list())
      expect(listData?.pages[0]?.total).toBe(1)
      expect(listData?.pages[0]?.list.map((o) => o.id)).toEqual(['2'])
    })

    it('leaves list cache unchanged when list cache is absent or id is not in cache', async () => {
      const api = makeOrdersApi({removeOrder: vi.fn().mockResolvedValue(undefined)})
      const queryClient = makeTestQueryClient()

      const {result} = await renderHook(() => useRemoveOrderMutation(), {
        wrapper: makeWrapper(api, queryClient),
      })

      // List cache absent
      await result.current.mutateAsync('1')
      expect(queryClient.getQueryData(orderKeys.list())).toBeUndefined()

      // List cache present, id not in it
      const initial: InfiniteData<Page<OrderSummary>, number> = {
        pageParams: [0],
        pages: [{total: 1, list: [makeOrderSummary({id: '2'})]}],
      }
      queryClient.setQueryData(orderKeys.list(), initial)
      await result.current.mutateAsync('999')
      expect(queryClient.getQueryData(orderKeys.list())).toBe(initial)
    })

    it('unmarks removing and notifies error when removal fails', async () => {
      const showSpy = vi.spyOn(notifications, 'show')
      const api = makeOrdersApi({
        removeOrder: vi.fn().mockRejectedValue(new HttpApiError('Forbidden', 403)),
      })
      const queryClient = makeTestQueryClient()

      const {result} = await renderHook(() => useRemoveOrderMutation(), {
        wrapper: makeWrapper(api, queryClient),
      })

      await expect(result.current.mutateAsync('1')).rejects.toThrow('Forbidden')
      expect(useUiStore.getState().removingIds).toEqual([])
      expect(showSpy).toHaveBeenCalledWith(expect.objectContaining({color: 'red', message: 'Forbidden'}))
    })
  })
})
