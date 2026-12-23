import {afterEach, assert, describe, it, vi} from 'vitest'
import {OrderStoreError, type OrderRecord} from '@clean-architecture-playground/core'
import {HttpOrderStore} from './http-order-store'

describe('HttpOrderStore', () => {
  afterEach(() => vi.restoreAllMocks())

  it('gets an order by its URL-encoded id', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(sampleOrder))
    const store = new HttpOrderStore('/backend')

    assert.deepEqual(await store.getOrder('a b'), sampleOrder)
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/backend/orders/a%20b')
    assert.equal(fetchSpy.mock.calls[0]?.[1]?.method, 'GET')
  })

  it('fetches paged orders and passes abort signal', async () => {
    const page = {list: [sampleOrder], total: 11}
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(page))
    const {signal} = new AbortController()
    const store = new HttpOrderStore('/backend')

    assert.deepEqual(await store.listOrders({offset: 10, limit: 5}, {signal}), page)
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/backend/orders?offset=10&limit=5')
    assert.strictEqual(fetchSpy.mock.calls[0]?.[1]?.signal, signal)
  })

  it('saves an order as JSON via PUT, answering with the order as saved', async () => {
    const savedOrder = {...sampleOrder, updatedDate: '2024-01-01T00:00:00.000Z'}
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(savedOrder))
    const store = new HttpOrderStore('/backend')

    assert.deepEqual(await store.saveOrder(sampleOrder), savedOrder)
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/backend/orders/5')
    assert.equal(fetchSpy.mock.calls[0]?.[1]?.method, 'PUT')
    assert.deepEqual(fetchSpy.mock.calls[0]?.[1]?.headers, {'Content-Type': 'application/json'})
    assert.deepEqual(JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body)), sampleOrder)
  })

  it('removes an order via DELETE and handles 204 No Content and empty bodies', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, {status: 204}))
      .mockResolvedValueOnce(new Response('', {status: 200}))
    const store = new HttpOrderStore('/backend')

    assert.isUndefined(await store.removeOrder('5'))
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/backend/orders/5')
    assert.equal(fetchSpy.mock.calls[0]?.[1]?.method, 'DELETE')
    assert.isUndefined(await store.removeOrder('6'))
  })

  it('uses /api as the default backend URL', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(sampleOrder))

    await new HttpOrderStore().getOrder('5')
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/api/orders/5')
  })

  it('turns backend errors with and without code and non-JSON errors into OrderStoreError', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(Response.json({message: 'Order missing', code: 'not-found'}, {status: 404}))
      .mockResolvedValueOnce(Response.json({message: 'Invalid payload'}, {status: 400}))
      .mockResolvedValueOnce(new Response('Bad Gateway', {status: 502, statusText: 'Bad Gateway'}))
    const store = new HttpOrderStore('/api')

    const withCode = await store.getOrder('9').catch((caught: unknown) => caught) as OrderStoreError
    assert.instanceOf(withCode, OrderStoreError)
    assert.equal(withCode.message, 'Order missing')
    assert.equal(withCode.code, 'not-found')

    const withoutCode = await store.getOrder('9').catch((caught: unknown) => caught) as OrderStoreError
    assert.instanceOf(withoutCode, OrderStoreError)
    assert.equal(withoutCode.message, 'Invalid payload')
    assert.isUndefined(withoutCode.code)

    const nonJson = await store.removeOrder('9').catch((caught: unknown) => caught) as OrderStoreError
    assert.instanceOf(nonJson, OrderStoreError)
    assert.equal(nonJson.message, 'The backend failed with 502 Bad Gateway')
    assert.equal(nonJson.code, 'backend-failure')
  })

  it('turns network failures into unreachable OrderStoreError and propagates aborts', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const store = new HttpOrderStore('/api')

    const netError = await store.saveOrder(sampleOrder).catch((caught: unknown) => caught) as OrderStoreError
    assert.instanceOf(netError, OrderStoreError)
    assert.equal(netError.code, 'unreachable')

    const preAborted = new AbortController()
    preAborted.abort(new DOMException('Cancelled early', 'AbortError'))
    const preError = await store.getOrder('1', {signal: preAborted.signal}).catch((caught: unknown) => caught) as Error
    assert.equal(preError.message, 'Cancelled early')

    const inFlight = new AbortController()
    vi.spyOn(globalThis, 'fetch').mockImplementationOnce((_, init) => new Promise((_, reject) => {
      init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
    }))
    const pending = store.listOrders({offset: 0, limit: 10}, {signal: inFlight.signal})
    inFlight.abort(new DOMException('Left the page', 'AbortError'))
    const abortError = await pending.catch((caught: unknown) => caught) as Error
    assert.equal(abortError.message, 'Left the page')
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
