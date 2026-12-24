import {afterEach, describe, expect, it, vi} from 'vitest'
import {OrderStoreError, type OrderRecord} from '@clean-architecture-playground/core'
import {HttpOrderStore} from './http-order-store'

describe('HttpOrderStore', () => {
  afterEach(() => vi.restoreAllMocks())

  it('gets an order by its URL-encoded id', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(sampleOrder))
    const store = new HttpOrderStore('/backend')

    expect(await store.getOrder('a b')).toEqual(sampleOrder)
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('/backend/orders/a%20b')
    expect(fetchSpy.mock.calls[0]?.[1]?.method).toBe('GET')
  })

  it('fetches paged orders and passes abort signal', async () => {
    const page = {list: [sampleOrder], total: 11}
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(page))
    const {signal} = new AbortController()
    const store = new HttpOrderStore('/backend')

    expect(await store.listOrders({offset: 10, limit: 5}, {signal})).toEqual(page)
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('/backend/orders?offset=10&limit=5')
    expect(fetchSpy.mock.calls[0]?.[1]?.signal).toBe(signal)
  })

  it('saves an order as JSON via PUT, answering with the order as saved', async () => {
    const savedOrder = {...sampleOrder, updatedDate: '2024-01-01T00:00:00.000Z'}
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(savedOrder))
    const store = new HttpOrderStore('/backend')

    expect(await store.saveOrder(sampleOrder)).toEqual(savedOrder)
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('/backend/orders/5')
    expect(fetchSpy.mock.calls[0]?.[1]?.method).toBe('PUT')
    expect(fetchSpy.mock.calls[0]?.[1]?.headers).toEqual({'Content-Type': 'application/json'})
    expect(JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body))).toEqual(sampleOrder)
  })

  it('removes an order via DELETE and handles 204 No Content and empty bodies', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, {status: 204}))
      .mockResolvedValueOnce(new Response('', {status: 200}))
    const store = new HttpOrderStore('/backend')

    expect(await store.removeOrder('5')).toBeUndefined()
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('/backend/orders/5')
    expect(fetchSpy.mock.calls[0]?.[1]?.method).toBe('DELETE')
    expect(await store.removeOrder('6')).toBeUndefined()
  })

  it('uses /api as the default backend URL', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(sampleOrder))

    await new HttpOrderStore().getOrder('5')
    expect(fetchSpy.mock.calls[0]?.[0]).toBe('/api/orders/5')
  })

  it('turns backend errors with and without code and non-JSON errors into OrderStoreError', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(Response.json({message: 'Order missing', code: 'not-found'}, {status: 404}))
      .mockResolvedValueOnce(Response.json({message: 'Invalid payload'}, {status: 400}))
      .mockResolvedValueOnce(new Response('Bad Gateway', {status: 502, statusText: 'Bad Gateway'}))
    const store = new HttpOrderStore('/api')

    const withCode = await store.getOrder('9').catch((caught: unknown) => caught) as OrderStoreError
    expect(withCode).toBeInstanceOf(OrderStoreError)
    expect(withCode.message).toBe('Order missing')
    expect(withCode.code).toBe('not-found')

    const withoutCode = await store.getOrder('9').catch((caught: unknown) => caught) as OrderStoreError
    expect(withoutCode).toBeInstanceOf(OrderStoreError)
    expect(withoutCode.message).toBe('Invalid payload')
    expect(withoutCode.code).toBeUndefined()

    const nonJson = await store.removeOrder('9').catch((caught: unknown) => caught) as OrderStoreError
    expect(nonJson).toBeInstanceOf(OrderStoreError)
    expect(nonJson.message).toBe('The backend failed with 502 Bad Gateway')
    expect(nonJson.code).toBe('backend-failure')
  })

  it('turns network failures into unreachable OrderStoreError and propagates aborts', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'))
    const store = new HttpOrderStore('/api')

    const netError = await store.saveOrder(sampleOrder).catch((caught: unknown) => caught) as OrderStoreError
    expect(netError).toBeInstanceOf(OrderStoreError)
    expect(netError.code).toBe('unreachable')

    const preAborted = new AbortController()
    preAborted.abort(new DOMException('Cancelled early', 'AbortError'))
    await expect(store.getOrder('1', {signal: preAborted.signal})).rejects.toBe(preAborted.signal.reason)

    const inFlight = new AbortController()
    vi.spyOn(globalThis, 'fetch').mockImplementationOnce((_, init) => new Promise((_, reject) => {
      init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
    }))
    const pending = store.listOrders({offset: 0, limit: 10}, {signal: inFlight.signal})
    inFlight.abort(new DOMException('Left the page', 'AbortError'))
    await expect(pending).rejects.toBe(inFlight.signal.reason)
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
