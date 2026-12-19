import {afterEach, assert, describe, it, vi} from 'vitest'
import {createOrdersApi, InvalidResponseError, toApiError} from './orders-api'

describe('ordersApi', () => {
  afterEach(() => vi.restoreAllMocks())

  it('lists orders and resolves user names', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(JSON.stringify({
        total: 1,
        list: [{
          id: '1',
          createdDate: '2024-01-01T00:00:00.000Z',
          updatedDate: '2024-01-01T00:00:00.000Z',
          user: 'u1',
          sum: 42.5,
          paymentStatus: 'unpaid',
          fulfillmentStatus: 'pending',
          shippingAddress: '123 Main',
        }],
      }), {status: 200}))
      .mockResolvedValueOnce(new Response(JSON.stringify([
        {id: 'u1', name: 'Alice', billingAddress: '456 Billing'},
      ]), {status: 200}))

    const api = createOrdersApi('/api')
    const page = await api.listOrders({offset: 0, limit: 10})

    assert.equal(fetchSpy.mock.calls[0]?.[0], '/api/orders?offset=0&limit=10')
    assert.equal(fetchSpy.mock.calls[1]?.[0], '/api/users?ids=u1')
    assert.equal(page.total, 1)
    assert.equal(page.list[0]?.userName, 'Alice')
  })

  it('rejects malformed responses with InvalidResponseError', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({total: -1, list: []}), {status: 200}),
    )

    const api = createOrdersApi('/api')
    const error = await api.listOrders({offset: 0, limit: 10}).catch((caught: unknown) => caught)

    assert.instanceOf(error, InvalidResponseError)
    assert.equal(toApiError(error).code, 'invalid-response')
  })

  it('parses API error responses cleanly', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({message: 'Order "999" is not found', code: 'not-found'}), {status: 404}),
    )

    const api = createOrdersApi('/api')
    const error = await api.getOrder('999').catch((caught: unknown) => caught)

    assert.deepEqual(toApiError(error), {message: 'Order "999" is not found', code: 'not-found'})
  })
})
