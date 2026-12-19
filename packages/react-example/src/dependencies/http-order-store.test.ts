import {afterEach, assert, describe, it, vi} from 'vitest'
import {OrderStoreError} from '@clean-architecture-playground/core'
import {HttpOrderStore} from './http-order-store'

describe('HttpOrderStore', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches paged orders and passes abort signal', async () => {
    const page = {list: [], total: 0}
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(page), {status: 200, headers: {'Content-Type': 'application/json'}}),
    )
    const controller = new AbortController()
    const store = new HttpOrderStore('/api')

    const result = await store.listOrders({offset: 10, limit: 5}, {signal: controller.signal})

    assert.deepEqual(result, page)
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/api/orders?offset=10&limit=5')
    assert.strictEqual(fetchSpy.mock.calls[0]?.[1]?.signal, controller.signal)
  })

  it('turns backend error responses into OrderStoreError with code', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({message: 'Order "9" is not found', code: 'not-found'}), {status: 404}),
    )
    const store = new HttpOrderStore('/api')

    const error = await store.getOrder('9').catch((caught: unknown) => caught)

    assert.instanceOf(error, OrderStoreError)
    assert.equal((error as OrderStoreError).message, 'Order "9" is not found')
    assert.equal((error as OrderStoreError).code, 'not-found')
  })

  it('turns network failures into unreachable OrderStoreError', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'))
    const store = new HttpOrderStore('/api')

    const error = await store.removeOrder('1').catch((caught: unknown) => caught)

    assert.instanceOf(error, OrderStoreError)
    assert.equal((error as OrderStoreError).code, 'unreachable')
  })
})
