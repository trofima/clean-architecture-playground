import {afterEach, assert, describe, it, vi} from 'vitest'
import {OrderStoreError, UserStoreError} from '@clean-architecture-playground/core'
import {HttpOrderStore} from './http-order-store'
import {HttpUserStore} from './http-user-store'

describe('HTTP stores', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches paged orders and converts errors into OrderStoreError', async () => {
    const page = {list: [], total: 0}
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify(page), {status: 200}),
    )
    const store = new HttpOrderStore('/api')
    assert.deepEqual(await store.listOrders({offset: 0, limit: 10}), page)
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/api/orders?offset=0&limit=10')

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({message: 'Order missing', code: 'not-found'}), {status: 404}),
    )
    const error = await store.getOrder('9').catch((caught: unknown) => caught)
    assert.instanceOf(error, OrderStoreError)
    assert.equal((error as OrderStoreError).code, 'not-found')
  })

  it('fetches users and converts errors into UserStoreError', async () => {
    const users = [{id: '1', name: 'Bob', billingAddress: '456 Ave'}]
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify(users), {status: 200}),
    )
    const store = new HttpUserStore('/api')
    assert.deepEqual(await store.getUsers(['1']), users)
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/api/users?ids=1')

    fetchSpy.mockRejectedValueOnce(new TypeError('network down'))
    const error = await store.getUser('1').catch((caught: unknown) => caught)
    assert.instanceOf(error, UserStoreError)
    assert.equal((error as UserStoreError).code, 'unreachable')
  })
})
