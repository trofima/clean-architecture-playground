import {defineComponent, h, ref} from 'vue'
import {createPinia} from 'pinia'
import ToastEventBus from 'primevue/toasteventbus'
import {type InfiniteData, QueryClient, VueQueryPlugin} from '@tanstack/vue-query'
import {afterEach, describe, expect, it, vi} from 'vitest'
import {render} from 'vitest-browser-vue'
import {useUiStore} from '@/shared/ui.store'
import {
  createDeferred,
  makeOrder,
  makeOrdersApi,
  makeOrderSummary,
  makePage,
  type MockOrdersApi,
} from '@/testing/fixtures'
import type {OrderSummary, Page} from './order'
import {HttpApiError} from './orders-api'
import {
  orderKeys,
  ORDERS_API,
  PAGE_SIZE,
  useOrderQuery,
  useOrdersListQuery,
  useRemoveOrderMutation,
  useSaveOrderMutation,
} from './queries'

const makeTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {retry: false, refetchOnWindowFocus: false},
    },
  })

const mountComposable = async <T, >(setupFn: () => T, api: MockOrdersApi, queryClient: QueryClient) => {
  const pinia = createPinia()
  let result!: T
  const Harness = defineComponent({
    setup() {
      result = setupFn()
      return () => h('div')
    },
  })
  await render(Harness, {
    global: {
      plugins: [pinia, [VueQueryPlugin, {queryClient}]],
      provide: {[ORDERS_API as symbol]: api},
    },
  })
  return {result, pinia, uiStore: useUiStore(pinia)}
}

describe('orders queries & mutations', () => {
  afterEach(() => vi.restoreAllMocks())

  it('builds stable query keys', () => {
    expect(orderKeys.all).toEqual(['orders'])
    expect(orderKeys.list()).toEqual(['orders', 'list'])
    expect(orderKeys.detail('42')).toEqual(['orders', 'detail', '42'])
  })

  describe('useOrdersListQuery', () => {
    it('refreshes the loaded range in one request and continues from the new count', async () => {
      const ids = Array.from({length: 15}, (_, i) => String(i + 1))
      const api = makeOrdersApi()
      api.listOrders
        .mockResolvedValueOnce(makePage(ids.slice(0, 10), 15))
        .mockResolvedValueOnce(makePage(ids.slice(10), 15))
        .mockResolvedValueOnce(makePage(ids.slice(1), 16))
        .mockResolvedValueOnce(makePage(['16', '17'], 16))
      const {result} = await mountComposable(useOrdersListQuery, api, makeTestQueryClient())
      await expect.poll(() => result.isSuccess.value).toBe(true)
      await result.fetchNextPage()
      await result.refresh()
      expect(api.listOrders).toHaveBeenCalledTimes(3)
      expect(api.listOrders).toHaveBeenLastCalledWith({offset: 0, limit: 15}, expect.any(AbortSignal))
      expect(result.data.value?.pages).toEqual([makePage(ids.slice(1), 16)])
      await result.fetchNextPage()
      expect(api.listOrders).toHaveBeenLastCalledWith({offset: 14, limit: 10}, expect.any(AbortSignal))
    })

    it('loads pages with PAGE_SIZE and stops once all orders are loaded', async () => {
      const api = makeOrdersApi({
        listOrders: vi.fn()
          .mockResolvedValueOnce(makePage(['1', '2'], 3))
          .mockResolvedValueOnce(makePage(['3'], 3)),
      })
      const queryClient = makeTestQueryClient()
      const {result} = await mountComposable(() => useOrdersListQuery(), api, queryClient)

      await expect.poll(() => result.isSuccess.value).toBe(true)
      expect(api.listOrders).toHaveBeenCalledWith({offset: 0, limit: PAGE_SIZE}, expect.any(AbortSignal))
      expect(result.hasNextPage.value).toBe(true)

      await result.fetchNextPage()
      await expect.poll(() => result.data.value?.pages.length).toBe(2)
      expect(api.listOrders).toHaveBeenLastCalledWith({offset: 2, limit: PAGE_SIZE}, expect.any(AbortSignal))
      expect(result.hasNextPage.value).toBe(false)
    })
  })

  describe('useOrderQuery', () => {
    it('loads a single order and reacts when id ref changes', async () => {
      const id = ref('7')
      const order7 = makeOrder({id: '7'})
      const order8 = makeOrder({id: '8'})
      const api = makeOrdersApi({
        getOrder: vi.fn()
          .mockResolvedValueOnce(order7)
          .mockResolvedValueOnce(order8),
      })
      const queryClient = makeTestQueryClient()
      const {result} = await mountComposable(() => useOrderQuery(id), api, queryClient)

      await expect.poll(() => result.data.value).toEqual(order7)
      expect(api.getOrder).toHaveBeenCalledWith('7', expect.any(AbortSignal))

      id.value = '8'
      await expect.poll(() => result.data.value).toEqual(order8)
      expect(api.getOrder).toHaveBeenLastCalledWith('8', expect.any(AbortSignal))
    })
  })

  describe('useSaveOrderMutation', () => {
    it('leaves a summary alone while the order is being removed', async () => {
      const client = makeTestQueryClient()
      const original = {pages: [makePage(['1'])], pageParams: [{offset: 0, limit: PAGE_SIZE}]}
      client.setQueryData(orderKeys.list(), original)
      const {result, uiStore} = await mountComposable(useSaveOrderMutation, makeOrdersApi(), client)
      uiStore.markRemoving('1')
      await result.mutateAsync(makeOrder({paymentStatus: 'paid'}))
      expect(client.getQueryData(orderKeys.list())).toEqual(original)
    })

    it('updates detail cache and matching order summary in list cache without touching other items', async () => {
      const savedOrder = makeOrder({id: '1', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'})
      const api = makeOrdersApi({saveOrder: vi.fn().mockResolvedValue(savedOrder)})
      const queryClient = makeTestQueryClient()
      queryClient.setQueryData<InfiniteData<Page<OrderSummary>>>(orderKeys.list(), {
        pageParams: [{offset: 0, limit: PAGE_SIZE}],
        pages: [{
          total: 2,
          list: [
            makeOrderSummary({id: '1', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
            makeOrderSummary({id: '2', paymentStatus: 'unpaid', fulfillmentStatus: 'pending'}),
          ],
        }],
      })

      const {result} = await mountComposable(() => useSaveOrderMutation(), api, queryClient)
      await result.mutateAsync(savedOrder)

      expect(queryClient.getQueryData(orderKeys.detail('1'))).toEqual(savedOrder)
      const listData = queryClient.getQueryData<InfiniteData<Page<OrderSummary>>>(orderKeys.list())
      expect(listData?.pages[0]?.list[0]?.paymentStatus).toBe('paid')
      expect(listData?.pages[0]?.list[0]?.fulfillmentStatus).toBe('fulfilled')
      expect(listData?.pages[0]?.list[1]?.paymentStatus).toBe('unpaid')
    })

    it('succeeds cleanly when list cache is not populated yet', async () => {
      const savedOrder = makeOrder({id: '9', paymentStatus: 'paid'})
      const api = makeOrdersApi({saveOrder: vi.fn().mockResolvedValue(savedOrder)})
      const queryClient = makeTestQueryClient()

      const {result} = await mountComposable(() => useSaveOrderMutation(), api, queryClient)
      await result.mutateAsync(savedOrder)

      expect(queryClient.getQueryData(orderKeys.detail('9'))).toEqual(savedOrder)
      expect(queryClient.getQueryData(orderKeys.list())).toBeUndefined()
    })

    it('notifies error when saving fails', async () => {
      const emitSpy = vi.spyOn(ToastEventBus, 'emit')
      const api = makeOrdersApi({
        saveOrder: vi.fn().mockRejectedValue(new HttpApiError('Conflict', 409)),
      })
      const queryClient = makeTestQueryClient()

      const {result} = await mountComposable(() => useSaveOrderMutation(), api, queryClient)
      await expect(result.mutateAsync(makeOrder())).rejects.toThrow('Conflict')
      expect(emitSpy).toHaveBeenCalledWith('add', expect.objectContaining({severity: 'error', detail: 'Conflict'}))
    })
  })

  describe('useRemoveOrderMutation', () => {
    it('marks order as removing while pending, clears detail cache, and removes it from list cache', async () => {
      const pending = createDeferred<void>()
      const api = makeOrdersApi({removeOrder: vi.fn().mockReturnValue(pending.promise)})
      const queryClient = makeTestQueryClient()
      queryClient.setQueryData(orderKeys.detail('1'), makeOrder({id: '1'}))
      queryClient.setQueryData<InfiniteData<Page<OrderSummary>>>(orderKeys.list(), {
        pageParams: [{offset: 0, limit: PAGE_SIZE}],
        pages: [{
          total: 2,
          list: [makeOrderSummary({id: '1'}), makeOrderSummary({id: '2'})],
        }],
      })

      const {result, uiStore} = await mountComposable(() => useRemoveOrderMutation(), api, queryClient)

      const removal = result.mutateAsync('1')
      await expect.poll(() => uiStore.removingIds).toEqual(['1'])

      pending.resolve(undefined)
      await removal

      expect(uiStore.removingIds).toEqual([])
      expect(queryClient.getQueryData(orderKeys.detail('1'))).toBeUndefined()
      const listData = queryClient.getQueryData<InfiniteData<Page<OrderSummary>>>(orderKeys.list())
      expect(listData?.pages[0]?.total).toBe(1)
      expect(listData?.pages[0]?.list.map((o) => o.id)).toEqual(['2'])
    })

    it('leaves list cache unchanged when list cache is absent or id is not in cache', async () => {
      const api = makeOrdersApi({removeOrder: vi.fn().mockResolvedValue(undefined)})
      const queryClient = makeTestQueryClient()

      const {result} = await mountComposable(() => useRemoveOrderMutation(), api, queryClient)

      await result.mutateAsync('1')
      expect(queryClient.getQueryData(orderKeys.list())).toBeUndefined()

      const initial: InfiniteData<Page<OrderSummary>> = {
        pageParams: [{offset: 0, limit: PAGE_SIZE}],
        pages: [{total: 1, list: [makeOrderSummary({id: '2'})]}],
      }
      queryClient.setQueryData(orderKeys.list(), initial)
      await result.mutateAsync('999')
      expect(queryClient.getQueryData(orderKeys.list())).toBe(initial)
    })

    it('unmarks removing and notifies error when removal fails', async () => {
      const emitSpy = vi.spyOn(ToastEventBus, 'emit')
      const api = makeOrdersApi({
        removeOrder: vi.fn().mockRejectedValue(new HttpApiError('Forbidden', 403)),
      })
      const queryClient = makeTestQueryClient()

      const {result, uiStore} = await mountComposable(() => useRemoveOrderMutation(), api, queryClient)

      await expect(result.mutateAsync('1')).rejects.toThrow('Forbidden')
      expect(uiStore.removingIds).toEqual([])
      expect(emitSpy).toHaveBeenCalledWith('add', expect.objectContaining({severity: 'error', detail: 'Forbidden'}))
    })
  })
})
