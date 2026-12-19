import {afterEach, assert, describe, it, vi} from 'vitest'
import {createOrdersApi, HttpApiError, InvalidResponseError, toApiError} from './orders-api'

const sampleDto = {
  id: '1',
  createdDate: '2024-01-01T10:00:00.000Z',
  updatedDate: '2024-01-02T12:00:00.000Z',
  user: 'u1',
  sum: 120.5,
  paymentStatus: 'unpaid',
  fulfillmentStatus: 'pending',
  shippingAddress: 'Old Address',
}

const sampleUser = {
  id: 'u1',
  name: 'Alice',
  billingAddress: 'Billing Ave',
}

describe('ordersApi', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('lists orders and attaches user names', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({total: 1, list: [sampleDto]}), {status: 200}))
      .mockResolvedValueOnce(new Response(JSON.stringify([sampleUser]), {status: 200}))
    vi.stubGlobal('fetch', fetchMock)

    const api = createOrdersApi('http://localhost:3001/api')
    const page = await api.listOrders({offset: 0, limit: 10})

    assert.equal(page.total, 1)
    assert.equal(page.list[0]?.userName, 'Alice')
    assert.equal(fetchMock.mock.calls[0]?.[0], 'http://localhost:3001/api/orders?offset=0&limit=10')
    assert.equal(fetchMock.mock.calls[1]?.[0], 'http://localhost:3001/api/users?ids=u1')
  })

  it('rejects malformed payloads with InvalidResponseError', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({total: -1, list: []}), {status: 200}),
    ))

    const api = createOrdersApi('http://localhost:3001/api')
    try {
      await api.listOrders({offset: 0, limit: 10})
      assert.fail('Expected listOrders to reject')
    } catch (error) {
      assert.instanceOf(error, InvalidResponseError)
      assert.equal(toApiError(error).code, 'invalid-response')
    }
  })

  it('surfaces backend error code and message as HttpApiError', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({message: 'Order "999" is not found', code: 'not-found'}), {status: 404}),
    ))

    const api = createOrdersApi('http://localhost:3001/api')
    try {
      await api.getOrder('999')
      assert.fail('Expected getOrder to reject')
    } catch (error) {
      assert.instanceOf(error, HttpApiError)
      assert.deepEqual(toApiError(error), {message: 'Order "999" is not found', code: 'not-found'})
    }
  })
})
