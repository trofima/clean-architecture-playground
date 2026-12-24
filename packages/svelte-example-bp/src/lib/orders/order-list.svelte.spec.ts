import {http, HttpResponse} from 'msw'
import {afterEach, describe, expect, it} from 'vitest'
import {backend} from '../../mocks/backend.ts'
import {network} from '../../mocks/browser.ts'
import {makeOrderRecord, makeOrderRecords} from '../../mocks/data.ts'
import {deferred} from '../../test/deferred.ts'
import {holdResponse, recordRequests} from '../../test/network.ts'
import {Confirmation} from '../notifications/confirmation.svelte.ts'
import {Toasts} from '../notifications/toasts.svelte.ts'
import {OrderList} from './order-list.svelte.ts'

const makeOrderList = ({pageSize}: {pageSize?: number} = {}) => {
  const toasts = new Toasts()
  const confirmation = new Confirmation()
  return {orderList: new OrderList({toasts, confirmation, pageSize}), toasts, confirmation}
}

const renderedOrderList = async (options?: {pageSize?: number}) => {
  const made = makeOrderList(options)
  await made.orderList.renderOnce()
  return made
}

const ids = (orderList: OrderList) => orderList.orders.map(({id}) => id)
const messages = (toasts: Toasts) => toasts.items.map(({message}) => message)
const failOrders = (status = 500) => network.use(http.get('*/api/orders', () =>
  HttpResponse.json({message: 'Oj vej', code: 'oj-vej'}, {status}), {once: true}))

afterEach(() => network.events.removeAllListeners())

describe('order list', () => {
  describe('before rendering', () => {
    it('is empty, and not loading', () => {
      const {orderList} = makeOrderList()
      expect(orderList).toMatchObject({orders: [], total: 0, page: 0, totalPages: 0, hasMore: false, canLoadMore: false, loading: false})
      expect(orderList.error).toBeUndefined()
    })

    it.each([0, -1, 1.5, Number.NaN])('rejects an invalid page size: %d', (pageSize) => {
      expect(() => makeOrderList({pageSize})).toThrow(new RangeError('Page size must be a positive integer'))
    })
  })

  describe('rendering', () => {
    it('loads the first page of 5 orders by default', async () => {
      const requests = recordRequests(network)
      await renderedOrderList()
      expect(requests[0]).toBe('GET /api/orders?offset=0&limit=5')
    })

    it.each([1, 10])('loads the first page of the page size: %d', async (pageSize) => {
      const requests = recordRequests(network)
      await renderedOrderList({pageSize})
      expect(requests[0]).toBe(`GET /api/orders?offset=0&limit=${pageSize}`)
    })

    it('is loading until the first page is loaded', async () => {
      const release = holdResponse(network, 'get', '*/api/orders')
      const {orderList} = makeOrderList()

      const rendering = orderList.renderOnce()
      expect(orderList).toMatchObject({loading: true, orders: [], page: 0})
      release()
      await rendering

      expect(orderList.loading).toBe(false)
    })

    it('shows the first page of orders, with their users\' names', async () => {
      const {orderList} = await renderedOrderList()

      expect(orderList).toMatchObject({total: 12, page: 1, totalPages: 3, hasMore: true})
      expect(orderList.orders).toEqual(makeOrderRecords(5).map(({id, createdDate, sum, paymentStatus, fulfillmentStatus}, index) => ({
        id, createdDate, sum, paymentStatus, fulfillmentStatus,
        userName: ['Punjk Srenjk', 'Chmykh Zhvykh', 'Mykola Kvitka'][index % 3],
      })))
    })

    it('shows an empty list', async () => {
      backend.seed({orders: []})
      const {orderList} = await renderedOrderList()
      expect(orderList).toMatchObject({orders: [], total: 0, page: 0, totalPages: 0, hasMore: false})
    })

    it('happens once: later calls resolve to the first', async () => {
      const {orderList} = makeOrderList()
      const requests = recordRequests(network)

      const rendering = orderList.renderOnce()
      expect(orderList.renderOnce()).toBe(rendering)
      await rendering
      await orderList.renderOnce()

      expect(requests.filter((request) => request.startsWith('GET /api/orders'))).toHaveLength(1)
    })

    it('shows why the first page failed to load, without notifying', async () => {
      failOrders()
      const {orderList, toasts} = await renderedOrderList()

      expect(orderList.error).toMatchObject({message: 'Oj vej', code: 'oj-vej'})
      expect(orderList.loading).toBe(false)
      expect(messages(toasts)).toEqual([])
    })

    it('shows invalid data from the backend as a failure', async () => {
      backend.seed({orders: [{...makeOrderRecord(), sum: -1}]})
      const {orderList} = await renderedOrderList()
      expect(orderList.error).toMatchObject({
        message: 'Invalid order record: has invalid fields: sum',
        code: 'invalid-record',
      })
    })
  })

  describe('loading more', () => {
    it('appends the next page', async () => {
      const {orderList} = await renderedOrderList()
      const requests = recordRequests(network)

      await orderList.loadMore()

      expect(requests[0]).toBe('GET /api/orders?offset=5&limit=5')
      expect(ids(orderList)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'])
      expect(orderList).toMatchObject({page: 2, total: 12, hasMore: true})
    })

    it('has no more to load once all orders are loaded', async () => {
      const {orderList} = await renderedOrderList()
      await orderList.loadMore()
      await orderList.loadMore()
      expect(orderList).toMatchObject({page: 3, hasMore: false})
      expect(orderList.orders).toHaveLength(12)
    })

    it('does nothing while the list is loading', async () => {
      const {orderList} = makeOrderList()
      const requests = recordRequests(network)

      const rendering = orderList.renderOnce()
      await orderList.loadMore()
      await rendering

      expect(requests.filter((request) => request.startsWith('GET /api/orders'))).toEqual(['GET /api/orders?offset=0&limit=5'])
    })

    it('notifies why it failed, keeping the orders shown', async () => {
      const {orderList, toasts} = await renderedOrderList()
      failOrders()

      await orderList.loadMore()

      expect(messages(toasts)).toEqual(['Oj vej'])
      expect(orderList.error).toBeUndefined()
      expect(orderList.orders).toHaveLength(5)
      expect(orderList.loading).toBe(false)
    })

    describe('being possible', () => {
      it('is possible, when there are more orders', async () => {
        const {orderList} = await renderedOrderList()
        expect(orderList.canLoadMore).toBe(true)
      })

      it('is not possible, once all orders are loaded', async () => {
        const {orderList} = await renderedOrderList()
        await orderList.loadMore()
        await orderList.loadMore()
        expect(orderList.canLoadMore).toBe(false)
      })

      it('is not possible while the list is loading', async () => {
        const {orderList} = makeOrderList()
        const rendering = orderList.renderOnce()
        expect(orderList.canLoadMore).toBe(false)
        await rendering
      })

      it('is not possible, when the first page failed to load', async () => {
        failOrders()
        const {orderList} = await renderedOrderList()
        expect(orderList.canLoadMore).toBe(false)
      })

      it('is possible again after it failed, so that loading again retries', async () => {
        const {orderList} = await renderedOrderList()
        failOrders()
        await orderList.loadMore()
        expect(orderList.canLoadMore).toBe(true)
      })
    })

    it('continues after the refreshed orders', async () => {
      const {orderList} = await renderedOrderList({pageSize: 2})
      const requests = recordRequests(network)

      await orderList.refresh()
      await orderList.loadMore()

      expect(requests.filter((request) => request.startsWith('GET /api/orders')))
        .toEqual(['GET /api/orders?offset=0&limit=2', 'GET /api/orders?offset=2&limit=2'])
      expect(orderList).toMatchObject({page: 2})
      expect(orderList.orders).toHaveLength(4)
    })

    it('loads the page after the remaining orders, after a removal', async () => {
      const {orderList, confirmation} = await renderedOrderList({pageSize: 2})
      const removing = orderList.remove('1')
      confirmation.answer(true)
      await removing
      const requests = recordRequests(network)

      await orderList.loadMore()

      expect(requests[0]).toBe('GET /api/orders?offset=1&limit=2')
      expect(ids(orderList)).toEqual(['2', '3', '4'])
    })
  })

  describe('refreshing', () => {
    it('loads again all the orders shown, replacing them', async () => {
      const {orderList} = await renderedOrderList()
      await orderList.loadMore()
      backend.orders = backend.orders.map((order) => ({...order, paymentStatus: 'paid'}))
      const requests = recordRequests(network)

      await orderList.refresh()

      expect(requests[0]).toBe('GET /api/orders?offset=0&limit=10')
      expect(orderList.orders).toHaveLength(10)
      expect(orderList.orders.every(({paymentStatus}) => paymentStatus === 'paid')).toBe(true)
      expect(orderList).toMatchObject({page: 2, total: 12})
    })

    it('shows the list as it is now, of another length', async () => {
      const {orderList} = await renderedOrderList()
      backend.seed({orders: makeOrderRecords(3, 20)})

      await orderList.refresh()

      expect(ids(orderList)).toEqual(['20', '21', '22'])
      expect(orderList).toMatchObject({page: 1, total: 3, hasMore: false})
    })

    it('loads a page at least, for an empty list', async () => {
      backend.seed({orders: []})
      const {orderList} = await renderedOrderList()
      backend.seed()
      const requests = recordRequests(network)

      await orderList.refresh()

      expect(requests[0]).toBe('GET /api/orders?offset=0&limit=5')
      expect(orderList.orders).toHaveLength(5)
    })

    it('hides the failure of the previous loading', async () => {
      failOrders()
      const {orderList} = await renderedOrderList()

      const refreshing = orderList.refresh()
      expect(orderList.error).toBeUndefined()
      await refreshing

      expect(orderList.error).toBeUndefined()
      expect(orderList.orders).toHaveLength(5)
    })

    it('notifies why it failed, keeping the orders shown', async () => {
      const {orderList, toasts} = await renderedOrderList()
      failOrders(503)

      await orderList.refresh()

      expect(messages(toasts)).toEqual(['Oj vej'])
      expect(orderList.orders).toHaveLength(5)
    })

    describe('drops the loading under way', () => {
      it('of more orders: its page is not shown', async () => {
        const {orderList} = await renderedOrderList()
        const releaseMore = holdResponse(network, 'get', '*/api/orders')

        const loadingMore = orderList.loadMore()
        backend.seed({orders: makeOrderRecords(2, 50)})
        await orderList.refresh()
        releaseMore()
        await loadingMore

        expect(ids(orderList)).toEqual(['50', '51'])
        expect(orderList.loading).toBe(false)
      })

      it('of a refresh, when the dropped page would arrive later', async () => {
        const {orderList} = await renderedOrderList()
        const releaseFirst = holdResponse(network, 'get', '*/api/orders')

        const first = orderList.refresh()
        backend.seed({orders: makeOrderRecords(1, 70)})
        await orderList.refresh()
        releaseFirst()
        await first

        expect(ids(orderList)).toEqual(['70'])
      })

      it('of a refresh, when the dropped page would arrive first', async () => {
        const {orderList} = await renderedOrderList()
        const releaseFirst = holdResponse(network, 'get', '*/api/orders')
        const first = orderList.refresh()
        const releaseSecond = holdResponse(network, 'get', '*/api/orders')
        const second = orderList.refresh()
        backend.seed({orders: makeOrderRecords(1, 80)})

        releaseFirst()
        await first
        expect(orderList.loading).toBe(true)
        releaseSecond()
        await second

        expect(ids(orderList)).toEqual(['80'])
        expect(orderList.loading).toBe(false)
      })

      it('while loading the users of its page', async () => {
        const {orderList} = await renderedOrderList()
        const requests = recordRequests(network)
        const releaseUsers = holdResponse(network, 'get', '*/api/users')

        const loadingMore = orderList.loadMore()
        await expect.poll(() => requests.some((request) => request.startsWith('GET /api/users'))).toBe(true)
        backend.seed({orders: makeOrderRecords(2, 90)})
        await orderList.refresh()
        releaseUsers()
        await loadingMore

        expect(ids(orderList)).toEqual(['90', '91'])
      })

      it('without showing or notifying its failure', async () => {
        const {orderList, toasts} = await renderedOrderList()
        const moreRequested = deferred()
        const releaseFailure = deferred()
        network.use(http.get('*/api/orders', async () => {
          moreRequested.resolve()
          await releaseFailure.promise
          return HttpResponse.json({message: 'Late failure'}, {status: 500})
        }, {once: true}))

        const loadingMore = orderList.loadMore()
        await moreRequested.promise
        await orderList.refresh()
        releaseFailure.resolve()
        await loadingMore

        expect(messages(toasts)).toEqual([])
        expect(orderList.error).toBeUndefined()
      })
    })
  })

  describe('removing an order', () => {
    it('asks to confirm the removal as dangerous', async () => {
      const {orderList, confirmation} = await renderedOrderList()

      void orderList.remove('2')

      expect(confirmation.pending).toEqual({message: 'Are you sure you want to remove this order?', type: 'danger'})
    })

    it('shows the order as being updated while the backend removes it', async () => {
      const {orderList, confirmation} = await renderedOrderList()
      const release = holdResponse(network, 'delete', '*/api/orders/:id')

      const removing = orderList.remove('2')
      expect(orderList.updating.has('2')).toBe(false)
      confirmation.answer(true)
      await expect.poll(() => orderList.updating.has('2')).toBe(true)
      release()
      await removing

      expect(orderList.updating.has('2')).toBe(false)
    })

    it('removes the order once confirmed', async () => {
      const {orderList, confirmation} = await renderedOrderList()
      const requests = recordRequests(network)

      const removing = orderList.remove('2')
      confirmation.answer(true)
      await removing

      expect(requests).toEqual(['DELETE /api/orders/2'])
      expect(ids(orderList)).toEqual(['1', '3', '4', '5'])
      expect(orderList.total).toBe(11)
      expect(backend.orders.map(({id}) => id)).not.toContain('2')
    })

    it('keeps the order when not confirmed', async () => {
      const {orderList, confirmation} = await renderedOrderList()
      const requests = recordRequests(network)

      const removing = orderList.remove('2')
      confirmation.answer(false)
      await removing

      expect(requests).toEqual([])
      expect(orderList.orders).toHaveLength(5)
      expect(orderList.updating.size).toBe(0)
    })

    it('keeps the order and notifies why, when the backend fails to remove it', async () => {
      const {orderList, confirmation, toasts} = await renderedOrderList()
      network.use(http.delete('*/api/orders/:id', () =>
        HttpResponse.json({message: 'Oj vej', code: 'oj-vej'}, {status: 500})))

      const removing = orderList.remove('2')
      confirmation.answer(true)
      await removing

      expect(ids(orderList)).toEqual(['1', '2', '3', '4', '5'])
      expect(orderList.total).toBe(12)
      expect(orderList.updating.has('2')).toBe(false)
      expect(messages(toasts)).toEqual(['Oj vej'])
    })

    it('does nothing for an order not in the list', async () => {
      const {orderList, confirmation} = await renderedOrderList()
      await orderList.remove('12')
      expect(confirmation.pending).toBeUndefined()
    })

    it('does nothing for an order being removed', async () => {
      const {orderList, confirmation} = await renderedOrderList()
      const release = holdResponse(network, 'delete', '*/api/orders/:id')
      const removing = orderList.remove('2')
      confirmation.answer(true)
      await expect.poll(() => orderList.updating.has('2')).toBe(true)

      await orderList.remove('2')

      expect(confirmation.pending).toBeUndefined()
      release()
      await removing
    })

    describe('when the list is loaded again meanwhile', () => {
      it('does not remove an order no longer listed once confirmed', async () => {
        const {orderList, confirmation, toasts} = await renderedOrderList()
        const requests = recordRequests(network)

        const removing = orderList.remove('1')
        backend.seed({orders: makeOrderRecords(3, 2)})
        await orderList.refresh()
        confirmation.answer(true)
        await removing

        expect(requests.filter((request) => request.startsWith('DELETE'))).toEqual([])
        expect(ids(orderList)).toEqual(['2', '3', '4'])
        expect(messages(toasts)).toEqual([])
      })

      it('keeps the list as loaded, when the order is removed', async () => {
        const {orderList, confirmation, toasts} = await renderedOrderList()
        const release = holdResponse(network, 'delete', '*/api/orders/:id')

        const removing = orderList.remove('1')
        confirmation.answer(true)
        await expect.poll(() => orderList.updating.has('1')).toBe(true)
        network.use(http.get('*/api/orders', () => HttpResponse.json({list: makeOrderRecords(3, 2), total: 3}), {once: true}))
        await orderList.refresh()
        release()
        await removing

        expect(ids(orderList)).toEqual(['2', '3', '4'])
        expect(orderList.total).toBe(3)
        expect(messages(toasts)).toEqual([])
      })

      it('keeps the list as loaded and notifies why, when the backend fails to remove the order', async () => {
        const {orderList, confirmation, toasts} = await renderedOrderList()
        const release = holdResponse(network, 'delete', '*/api/orders/:id')
        network.use(http.delete('*/api/orders/:id', () => HttpResponse.json({message: 'Oj vej'}, {status: 500})))

        const removing = orderList.remove('1')
        confirmation.answer(true)
        await expect.poll(() => orderList.updating.has('1')).toBe(true)
        backend.seed({orders: makeOrderRecords(3, 2)})
        await orderList.refresh()
        release()
        await removing

        expect(ids(orderList)).toEqual(['2', '3', '4'])
        expect(messages(toasts)).toEqual(['Oj vej'])
      })
    })
  })

  describe('following saved orders', () => {
    it('shows the saved statuses of a listed order', async () => {
      const {orderList} = await renderedOrderList()

      orderList.applySaved({id: '2', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'})

      expect(orderList.orders[1]).toMatchObject({id: '2', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'})
      expect(orderList.orders[0]).toMatchObject({paymentStatus: 'unpaid', fulfillmentStatus: 'pending'})
    })

    it('ignores an order not listed', async () => {
      const {orderList} = await renderedOrderList()
      const orders = orderList.orders

      orderList.applySaved({id: '12', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'})

      expect(orderList.orders).toBe(orders)
    })

    it('ignores an order being removed', async () => {
      const {orderList, confirmation} = await renderedOrderList()
      const release = holdResponse(network, 'delete', '*/api/orders/:id')
      const removing = orderList.remove('2')
      confirmation.answer(true)
      await expect.poll(() => orderList.updating.has('2')).toBe(true)

      orderList.applySaved({id: '2', paymentStatus: 'paid', fulfillmentStatus: 'fulfilled'})

      expect(orderList.orders[1]).toMatchObject({paymentStatus: 'unpaid'})
      release()
      await removing
    })
  })

  describe('disposed', () => {
    it('does not show a page loaded after', async () => {
      const {orderList} = await renderedOrderList()
      const release = holdResponse(network, 'get', '*/api/orders')

      const loadingMore = orderList.loadMore()
      orderList.dispose()
      release()
      await loadingMore

      expect(orderList.orders).toHaveLength(5)
    })
  })
})
