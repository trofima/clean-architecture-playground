import {afterEach, assert, describe, it, vi} from 'vitest'
import {OrderStoreError, type OrderRecord} from '@clean-architecture-playground/core'
import {HttpOrderStore} from './http-order-store'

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

describe('HttpOrderStore', () => {
  afterEach(() => vi.restoreAllMocks())

  it('gets an order by its URL-encoded id', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(sampleOrder))
    const store = new HttpOrderStore('/backend')

    assert.deepEqual(await store.getOrder('a b'), sampleOrder)
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/backend/orders/a%20b')
    assert.equal(fetchSpy.mock.calls[0]?.[1]?.method, 'GET')
  })

  it('fetches paged orders and passes abort signal', async () => {
    const page = {list: [sampleOrder], total: 11}
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(page))
    const controller = new AbortController()
    const store = new HttpOrderStore('/backend')

    const result = await store.listOrders({offset: 10, limit: 5}, {signal: controller.signal})

    assert.deepEqual(result, page)
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/backend/orders?offset=10&limit=5')
    assert.strictEqual(fetchSpy.mock.calls[0]?.[1]?.signal, controller.signal)
  })

  it('saves an order as JSON via PUT', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(sampleOrder))
    const store = new HttpOrderStore('/backend')

    assert.isUndefined(await store.saveOrder(sampleOrder))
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
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(sampleOrder))

    await new HttpOrderStore().getOrder('5')
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/api/orders/5')
  })

  it('turns backend error responses into OrderStoreError with and without code', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(json({message: 'Order "9" is not found', code: 'not-found'}, 404))
      .mockResolvedValueOnce(json({message: 'Validation failed'}, 400))
    const store = new HttpOrderStore('/api')

    const withCode = await store.getOrder('9').catch((caught: unknown) => caught) as OrderStoreError
    assert.instanceOf(withCode, OrderStoreError)
    assert.equal(withCode.message, 'Order "9" is not found')
    assert.equal(withCode.code, 'not-found')

    const withoutCode = await store.getOrder('9').catch((caught: unknown) => caught) as OrderStoreError
    assert.instanceOf(withoutCode, OrderStoreError)
    assert.equal(withoutCode.message, 'Validation failed')
    assert.isUndefined(withoutCode.code)
  })

  it('turns non-JSON backend failures into backend-failure OrderStoreError', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('Bad Gateway', {status: 502, statusText: 'Bad Gateway'}),
    )
    const store = new HttpOrderStore('/api')

    const error = await store.removeOrder('5').catch((caught: unknown) => caught) as OrderStoreError
    assert.instanceOf(error, OrderStoreError)
    assert.equal(error.message, 'The backend failed with 502 Bad Gateway')
    assert.equal(error.code, 'backend-failure')
  })

  it('turns network failures into unreachable OrderStoreError', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    const store = new HttpOrderStore('/api')

    const error = await store.removeOrder('1').catch((caught: unknown) => caught) as OrderStoreError
    assert.instanceOf(error, OrderStoreError)
    assert.equal(error.message, 'The backend is unreachable')
    assert.equal(error.code, 'unreachable')
  })

  it('propagates abort reason when aborted before or during fetch', async () => {
    const preAborted = new AbortController()
    preAborted.abort(new DOMException('Already cancelled', 'AbortError'))
    const store = new HttpOrderStore('/api')

    const preError = await store.getOrder('1', {signal: preAborted.signal}).catch((caught: unknown) => caught) as Error
    assert.equal(preError.message, 'Already cancelled')

    const inFlight = new AbortController()
    vi.spyOn(globalThis, 'fetch').mockImplementation((_, init) => new Promise((_, reject) => {
      init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
    }))
    const pending = store.listOrders({offset: 0, limit: 10}, {signal: inFlight.signal})
    inFlight.abort(new DOMException('Left the page', 'AbortError'))

    const abortError = await pending.catch((caught: unknown) => caught) as Error
    assert.equal(abortError.message, 'Left the page')
  })
})
