import {afterEach, assert, describe, it, vi} from 'vitest'
import {OrderStoreError, UserStoreError, type OrderRecord} from '@clean-architecture-playground/core'
import {HttpOrderStore} from './http-order-store'
import {HttpUserStore} from './http-user-store'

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

const users = [
  {id: '1', name: 'Alice', billingAddress: '123 St'},
  {id: '2', name: 'Bob', billingAddress: '456 Ave'},
]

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
    const {signal} = new AbortController()
    const store = new HttpOrderStore('/backend')

    assert.deepEqual(await store.listOrders({offset: 10, limit: 5}, {signal}), page)
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/backend/orders?offset=10&limit=5')
    assert.strictEqual(fetchSpy.mock.calls[0]?.[1]?.signal, signal)
  })

  it('saves an order as JSON via PUT, answering with the order as saved', async () => {
    const savedOrder = {...sampleOrder, updatedDate: '2024-01-01T00:00:00.000Z'}
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(savedOrder))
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
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(sampleOrder))

    await new HttpOrderStore().getOrder('5')
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/api/orders/5')
  })

  it('turns backend errors with and without code and non-JSON errors into OrderStoreError', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(json({message: 'Order missing', code: 'not-found'}, 404))
      .mockResolvedValueOnce(json({message: 'Invalid payload'}, 400))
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

describe('HttpUserStore', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches single user and multiple users with default URL and abort signal', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(json(users[0]))
      .mockResolvedValueOnce(json(users))
    const {signal} = new AbortController()
    const store = new HttpUserStore()

    assert.deepEqual(await store.getUser('a b'), users[0])
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/api/users/a%20b')

    assert.deepEqual(await store.getUsers(['1', '2'], {signal}), users)
    assert.equal(fetchSpy.mock.calls[1]?.[0], '/api/users?ids=1%2C2')
    assert.strictEqual(fetchSpy.mock.calls[1]?.[1]?.signal, signal)
  })

  it('converts backend and network failures into UserStoreError', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(json({message: 'User missing', code: 'not-found'}, 404))
      .mockRejectedValueOnce(new TypeError('network down'))
    const store = new HttpUserStore('/api')

    const notFound = await store.getUser('99').catch((caught: unknown) => caught) as UserStoreError
    assert.instanceOf(notFound, UserStoreError)
    assert.equal(notFound.message, 'User missing')
    assert.equal(notFound.code, 'not-found')

    const netErr = await store.getUsers(['1']).catch((caught: unknown) => caught) as UserStoreError
    assert.instanceOf(netErr, UserStoreError)
    assert.equal(netErr.code, 'unreachable')
  })
})
