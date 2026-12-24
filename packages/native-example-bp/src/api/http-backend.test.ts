import {afterEach, describe, expect, it, vi} from 'vitest'
import {makeOrderRecord, makeUser} from '../../test/fixtures.js'
import {ApiError} from './api-error.js'
import {HttpBackend} from './http-backend.js'

describe('HttpBackend', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  const answer = (response: () => Response | Promise<Response>) =>
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => response())

  const sent = (fetch: ReturnType<typeof answer>) => {
    const [url, init] = fetch.mock.calls[0]
    return {url, method: init?.method, body: init?.body && JSON.parse(String(init.body)), headers: init?.headers}
  }

  it('lists a page of orders', async () => {
    const page = {list: [makeOrderRecord()], total: 11}
    const fetch = answer(() => Response.json(page))

    await expect(new HttpBackend().listOrders({offset: 10, limit: 5})).resolves.toEqual(page)
    expect(sent(fetch)).toMatchObject({url: '/api/orders?offset=10&limit=5', method: 'GET'})
  })

  it('gets an order by its id', async () => {
    const order = makeOrderRecord({id: 'a b'})
    const fetch = answer(() => Response.json(order))

    await expect(new HttpBackend({baseUrl: '/backend'}).getOrder('a b')).resolves.toEqual(order)
    expect(sent(fetch).url).toBe('/backend/orders/a%20b')
  })

  it('saves an order as JSON', async () => {
    const order = makeOrderRecord({id: '5'})
    const fetch = answer(() => Response.json({...order, updatedDate: '2025-01-01T00:00:00.000Z'}))

    await new HttpBackend().saveOrder(order)
    expect(sent(fetch)).toEqual({
      url: '/api/orders/5',
      method: 'PUT',
      body: order,
      headers: {'Content-Type': 'application/json'},
    })
  })

  it('removes an order', async () => {
    const fetch = answer(() => new Response(null, {status: 204}))

    await expect(new HttpBackend().removeOrder('5')).resolves.toBeUndefined()
    expect(sent(fetch)).toMatchObject({url: '/api/orders/5', method: 'DELETE'})
  })

  it('gets users, one or many', async () => {
    const users = [makeUser({id: '1'}), makeUser({id: '2'})]
    const fetch = answer(() => Response.json(users))

    await expect(new HttpBackend().getUsers(['1', '2'])).resolves.toEqual(users)
    expect(sent(fetch).url).toBe('/api/users?ids=1%2C2')

    fetch.mockClear().mockImplementation(async () => Response.json(users[0]))
    await expect(new HttpBackend().getUser('1')).resolves.toEqual(users[0])
    expect(sent(fetch).url).toBe('/api/users/1')
  })

  it('fails as the server tells', async () => {
    answer(() => Response.json({message: 'Order "5" is not found', code: 'not-found'}, {status: 404}))

    await expect(new HttpBackend().getOrder('5')).rejects.toEqual(new ApiError('Order "5" is not found', 'not-found'))
  })

  it('fails when the server answers without telling why', async () => {
    answer(() => new Response('Bad Gateway', {status: 502, statusText: 'Bad Gateway'}))

    await expect(new HttpBackend().removeOrder('5'))
      .rejects.toEqual(new ApiError('The server failed with 502 Bad Gateway', 'server-failure'))
  })

  it('fails when the server cannot be reached', async () => {
    answer(() => Promise.reject(new TypeError('Failed to fetch')))

    await expect(new HttpBackend().saveOrder(makeOrderRecord()))
      .rejects.toEqual(new ApiError('The server is unreachable', 'unreachable'))
  })

  it('lets fetch cancel an aborted request, failing with the abort reason', async () => {
    const controller = new AbortController()
    const reason = new DOMException('The page is gone', 'AbortError')
    vi.spyOn(globalThis, 'fetch').mockImplementation((_, init) => new Promise((_, reject) =>
      init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))))

    const listing = new HttpBackend().listOrders({offset: 0, limit: 10}, {signal: controller.signal})
    controller.abort(reason)

    await expect(listing).rejects.toBe(reason)
  })
})
