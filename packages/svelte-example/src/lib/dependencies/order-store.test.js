import {expect, suite, test} from 'vitest'
import {OrderStoreError} from '@clean-architecture-playground/core'
import {HttpOrderStore} from './order-store.js'
import {jsonResponse, makeFetchMock, requestsOf} from './test-fixtures.js'

suite('http order store', () => {
  test('get an order by its id', async () => {
    const fetch = makeFetchMock(() => jsonResponse(order))
    const store = new HttpOrderStore(fetch, '/backend')

    expect(await store.getOrder('a b')).toEqual(order)
    expect(requestsOf(fetch)).toEqual([{url: '/backend/orders/a%20b', method: 'GET', body: undefined}])
  })

  test('list a page of orders', async () => {
    const fetch = makeFetchMock(() => jsonResponse({list: [order], total: 11}))
    const store = new HttpOrderStore(fetch, '/backend')

    expect(await store.listOrders({offset: 10, limit: 5})).toEqual({list: [order], total: 11})
    expect(requestsOf(fetch)[0].url).toBe('/backend/orders?offset=10&limit=5')
  })

  test('save an order as json, answering with it as saved', async () => {
    const savedOrder = {...order, updatedDate: '2024-01-01T00:00:00.000Z'}
    const fetch = makeFetchMock(() => jsonResponse(savedOrder))
    const store = new HttpOrderStore(fetch, '/backend')

    expect(await store.saveOrder(order)).toEqual(savedOrder)
    expect(requestsOf(fetch)).toEqual([{url: '/backend/orders/5', method: 'PUT', body: order}])
    expect(fetch.mock.calls[0][1].headers['Content-Type']).toBe('application/json')
  })

  test('remove an order', async () => {
    const fetch = makeFetchMock(() => new Response(null, {status: 204}))
    const store = new HttpOrderStore(fetch, '/backend')

    expect(await store.removeOrder('5')).toBeUndefined()
    expect(requestsOf(fetch)).toEqual([{url: '/backend/orders/5', method: 'DELETE', body: undefined}])
  })

  test('ask the dummy backend at /api by default', async () => {
    const fetch = makeFetchMock(() => jsonResponse(order))

    await new HttpOrderStore(fetch).getOrder('5')

    expect(requestsOf(fetch)[0].url).toBe('/api/orders/5')
  })

  test('fail as the backend tells', async () => {
    const store = new HttpOrderStore(makeFetchMock(() =>
      jsonResponse({message: 'Order "5" is not found', code: 'not-found'}, 404)))

    const error = await store.getOrder('5').catch((reason) => reason)

    expect(error).toBeInstanceOf(OrderStoreError)
    expect(error.message).toBe('Order "5" is not found')
    expect(error.code).toBe('not-found')
  })

  test('fail when the backend answers without telling why', async () => {
    const store = new HttpOrderStore(makeFetchMock(() =>
      new Response('Bad Gateway', {status: 502, statusText: 'Bad Gateway'})))

    const error = await store.removeOrder('5').catch((reason) => reason)

    expect(error).toBeInstanceOf(OrderStoreError)
    expect(error.message).toBe('The backend failed with 502 Bad Gateway')
    expect(error.code).toBe('backend-failure')
  })

  test('fail when the backend cannot be reached', async () => {
    const store = new HttpOrderStore(makeFetchMock(() => Promise.reject(new TypeError('Failed to fetch'))))

    const error = await store.saveOrder(order).catch((reason) => reason)

    expect(error).toBeInstanceOf(OrderStoreError)
    expect(error.message).toBe('The backend is unreachable')
    expect(error.code).toBe('unreachable')
  })

  test('let fetch cancel the request when aborted, failing with the abort reason', async () => {
    const abortController = new AbortController()
    const fetch = makeFetchMock((_, {signal}) => new Promise((_, reject) =>
      signal.addEventListener('abort', () => reject(signal.reason))))
    const store = new HttpOrderStore(fetch)

    const answer = store.listOrders({offset: 0, limit: 10}, {signal: abortController.signal})
    abortController.abort(new DOMException('Left the page', 'AbortError'))

    await expect(answer).rejects.toBe(abortController.signal.reason)
  })
})

const order = {
  id: '5',
  createdDate: '2023-01-29T08:00:00.000Z',
  updatedDate: '2023-02-03T08:00:00.000Z',
  user: '5',
  sum: 395.95,
  paymentStatus: 'paid',
  fulfillmentStatus: 'fulfilled',
  shippingAddress: 'Ukraine, Melitopol, Sonyachna St, 23',
}
