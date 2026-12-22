import {afterEach, assert, describe, it, vi} from 'vitest'
import {OrderStoreError, type OrderRecord} from '@clean-architecture-playground/core'
import {HttpOrderStore} from './http-order-store'
import {makeQueryClient} from './query-client'

describe('HttpOrderStore', () => {
  afterEach(() => vi.restoreAllMocks())

  it('gets an order by its URL-encoded id', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(sampleOrder))
    const store = makeStore('/backend')

    assert.deepEqual(await store.getOrder('a b'), sampleOrder)
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/backend/orders/a%20b')
  })

  it('serves a fetched order from the cache', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(sampleOrder))
    const store = makeStore()

    await store.getOrder('5')
    assert.deepEqual(await store.getOrder('5'), sampleOrder)
    assert.equal(fetchSpy.mock.calls.length, 1)
  })

  it('fetches paged orders', async () => {
    const page = {list: [sampleOrder], total: 11}
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(page))
    const store = makeStore('/backend')

    assert.deepEqual(await store.listOrders({offset: 10, limit: 5}), page)
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/backend/orders?offset=10&limit=5')
  })

  it('fetches a page again when asked again, so refreshing gets fresh orders', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json({list: [sampleOrder], total: 1}))
    const store = makeStore()

    await store.listOrders({offset: 0, limit: 10})
    await store.listOrders({offset: 0, limit: 10})
    assert.equal(fetchSpy.mock.calls.length, 2)
  })

  it('saves an order as JSON via PUT, answering with and caching the order as saved', async () => {
    const savedOrder = {...sampleOrder, updatedDate: '2024-01-01T00:00:00.000Z'}
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(savedOrder))
    const store = makeStore('/backend')

    assert.deepEqual(await store.saveOrder(sampleOrder), savedOrder)
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/backend/orders/5')
    assert.equal(fetchSpy.mock.calls[0]?.[1]?.method, 'PUT')
    assert.deepEqual(fetchSpy.mock.calls[0]?.[1]?.headers, {'Content-Type': 'application/json'})
    assert.deepEqual(JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body)), sampleOrder)

    assert.deepEqual(await store.getOrder('5'), savedOrder)
    assert.equal(fetchSpy.mock.calls.length, 1)
  })

  it('removes an order via DELETE, answered with 204 No Content', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, {status: 204}))
    const store = makeStore('/backend')

    assert.isUndefined(await store.removeOrder('5'))
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/backend/orders/5')
    assert.equal(fetchSpy.mock.calls[0]?.[1]?.method, 'DELETE')
  })

  it('drops a removed order from the cache', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(json(sampleOrder))
      .mockResolvedValueOnce(new Response(null, {status: 204}))
      .mockResolvedValueOnce(json({message: 'Order "5" is not found', code: 'not-found'}, 404))
    const store = makeStore()

    await store.getOrder('5')
    await store.removeOrder('5')
    const error = await store.getOrder('5').catch((caught: unknown) => caught) as OrderStoreError

    assert.equal(error.code, 'not-found')
    assert.equal(fetchSpy.mock.calls.length, 3)
  })

  it('uses /api as the default backend URL', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(sampleOrder))

    await makeStore().getOrder('5')
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/api/orders/5')
  })

  it('turns backend error responses into OrderStoreError with and without code, without retrying', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(json({message: 'Order "9" is not found', code: 'not-found'}, 404))
      .mockResolvedValueOnce(json({message: 'Validation failed'}, 400))
    const store = makeStore()

    const withCode = await store.getOrder('9').catch((caught: unknown) => caught) as OrderStoreError
    assert.instanceOf(withCode, OrderStoreError)
    assert.equal(withCode.message, 'Order "9" is not found')
    assert.equal(withCode.code, 'not-found')

    const withoutCode = await store.getOrder('9').catch((caught: unknown) => caught) as OrderStoreError
    assert.instanceOf(withoutCode, OrderStoreError)
    assert.equal(withoutCode.message, 'Validation failed')
    assert.isUndefined(withoutCode.code)

    assert.equal(fetchSpy.mock.calls.length, 2)
  })

  it('turns non-JSON backend failures into backend-failure OrderStoreError', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('Bad Gateway', {status: 502, statusText: 'Bad Gateway'}),
    )
    const store = makeStore()

    const error = await store.removeOrder('5').catch((caught: unknown) => caught) as OrderStoreError
    assert.instanceOf(error, OrderStoreError)
    assert.equal(error.message, 'The backend failed with 502 Bad Gateway')
    assert.equal(error.code, 'backend-failure')
  })

  it('retries a read twice when the backend is unreachable', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(json(sampleOrder))
    const store = makeStore()

    assert.deepEqual(await store.getOrder('5'), sampleOrder)
    assert.equal(fetchSpy.mock.calls.length, 3)
  })

  it('turns network failures into unreachable OrderStoreError once retries run out', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    const store = makeStore()

    const error = await store.listOrders({offset: 0, limit: 10}).catch((caught: unknown) => caught) as OrderStoreError
    assert.instanceOf(error, OrderStoreError)
    assert.equal(error.message, 'The backend is unreachable')
    assert.equal(error.code, 'unreachable')
    assert.equal(fetchSpy.mock.calls.length, 3)
  })

  it('does not retry writes', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    const store = makeStore()

    const error = await store.removeOrder('1').catch((caught: unknown) => caught) as OrderStoreError
    assert.equal(error.code, 'unreachable')
    assert.equal(fetchSpy.mock.calls.length, 1)
  })

  it('sends core\'s abort signal with the request and rejects with its reason', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(rejectOnAbort)
    const leaving = new AbortController()

    const pending = makeStore().listOrders({offset: 0, limit: 10}, {signal: leaving.signal})
    leaving.abort(new DOMException('Left the page', 'AbortError'))
    const error = await pending.catch((caught: unknown) => caught) as Error

    assert.equal(error.message, 'Left the page')
    assert.strictEqual(fetchSpy.mock.calls[0]?.[1]?.signal, leaving.signal)
  })

  it('does not cache an order whose request was aborted', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockImplementationOnce(rejectOnAbort)
      .mockResolvedValueOnce(json(sampleOrder))
    const store = makeStore()
    const leaving = new AbortController()

    const pending = store.getOrder('5', {signal: leaving.signal})
    leaving.abort(new DOMException('Left the page', 'AbortError'))
    await pending.catch(() => {})

    assert.deepEqual(await store.getOrder('5'), sampleOrder)
    assert.equal(fetchSpy.mock.calls.length, 2)
  })
})

const sampleOrder: OrderRecord = {
  id: '5',
  createdDate: '2023-01-29T08:00:00.000Z',
  updatedDate: '2023-02-03T08:00:00.000Z',
  user: '5',
  sum: 395.95,
  paymentStatus: 'paid',
  fulfillmentStatus: 'fulfilled',
  shippingAddress: 'Ukraine, Melitopol, Sonyachna St, 23',
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}})

// Like fetch: never answers, but rejects with the abort reason once its signal is aborted
const rejectOnAbort = (_: unknown, init?: RequestInit) => new Promise<Response>((_, reject) => {
  init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
})

const makeStore = (baseUrl?: string) => new HttpOrderStore(makeQueryClient({retryDelay: 0}), baseUrl)
