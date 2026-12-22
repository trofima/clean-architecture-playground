import {http, HttpResponse} from 'msw'
import {beforeEach, describe, expect, it} from 'vitest'
import {backend} from '../../mocks/backend.ts'
import {makeOrderRecord, makeUser} from '../../mocks/data.ts'
import {network} from '../../mocks/node.ts'
import {ApiError} from './api-error.ts'
import {getOrder, listOrders, removeOrder, saveOrder} from './orders.ts'

// Node has no page to resolve the app's relative URLs against: the browser's fetch would
const fetch: typeof globalThis.fetch = (url, init) => globalThis.fetch(new URL(String(url), 'http://localhost'), init)

// The requests the backend gets, as method and path
const recordRequests = () => {
  const requests: string[] = []
  network.events.on('request:start', ({request}) => {
    const {pathname, search} = new URL(request.url)
    requests.push(`${request.method} ${pathname}${decodeURIComponent(search)}`)
  })
  return requests
}

const order = makeOrderRecord({id: '5', user: '2'})
const user = makeUser({id: '2', name: 'Chmykh Zhvykh'})

beforeEach(() => network.events.removeAllListeners())

describe('listOrders', () => {
  it('asks for a page of orders, then for their users at once, each once', async () => {
    backend.seed({orders: [
      makeOrderRecord({id: '1', user: '2'}), makeOrderRecord({id: '2', user: '1'}), makeOrderRecord({id: '3', user: '2'}),
    ]})
    const requests = recordRequests()

    await listOrders({offset: 0, limit: 5}, {fetch})

    expect(requests).toEqual(['GET /api/orders?offset=0&limit=5', 'GET /api/users?ids=2,1'])
  })

  it('answers with the page of orders, with their users\' names', async () => {
    backend.seed({orders: [makeOrderRecord({id: '1'}), order, makeOrderRecord({id: '9'})], users: [makeUser(), user]})

    const page = await listOrders({offset: 1, limit: 1}, {fetch})

    expect(page).toEqual({
      total: 3,
      list: [{
        id: '5',
        createdDate: order.createdDate,
        sum: order.sum,
        paymentStatus: order.paymentStatus,
        fulfillmentStatus: order.fulfillmentStatus,
        userName: 'Chmykh Zhvykh',
      }],
    })
  })

  it('gives no name to an order whose user is not found', async () => {
    backend.seed({orders: [order], users: []})
    const {list} = await listOrders({offset: 0, limit: 5}, {fetch})
    expect(list[0]?.userName).toBeUndefined()
  })

  it('does not ask for users of an empty page', async () => {
    backend.seed({orders: []})
    const requests = recordRequests()

    expect(await listOrders({offset: 0, limit: 5}, {fetch})).toEqual({list: [], total: 0})
    expect(requests).toEqual(['GET /api/orders?offset=0&limit=5'])
  })

  it('fails on an invalid page', async () => {
    network.use(http.get('*/api/orders', () => HttpResponse.json({list: [order], total: 0})))
    await expect(listOrders({offset: 0, limit: 5}, {fetch})).rejects.toThrow(expect.objectContaining({
      message: 'Invalid order page record: total is less than list length',
      code: 'invalid-record',
    }))
  })

  it('fails on invalid users', async () => {
    network.use(http.get('*/api/users', () => HttpResponse.json([{...user, name: 5}])))
    await expect(listOrders({offset: 0, limit: 5}, {fetch})).rejects.toThrow(expect.objectContaining({
      message: 'Invalid user record: has invalid fields: name',
      code: 'invalid-record',
    }))
  })

  it('passes the abort signal on, failing with its reason', async () => {
    const abortController = new AbortController()
    network.use(http.get('*/api/orders', () => new Promise<never>(() => {})))

    const listing = listOrders({offset: 0, limit: 5}, {fetch, signal: abortController.signal})
    abortController.abort(new DOMException('Left the page', 'AbortError'))

    await expect(listing).rejects.toThrow('Left the page')
  })
})

describe('getOrder', () => {
  it('answers with the order and its user', async () => {
    backend.seed({orders: [order], users: [user]})
    const requests = recordRequests()

    expect(await getOrder('5', {fetch})).toEqual({...order, user})
    expect(requests).toEqual(['GET /api/orders/5', 'GET /api/users/2'])
  })

  it('asks for the order by its id as a URL segment', async () => {
    backend.seed({orders: [makeOrderRecord({id: 'a b/c'})]})
    const requests = recordRequests()

    await getOrder('a b/c', {fetch})

    expect(requests[0]).toBe('GET /api/orders/a%20b%2Fc')
  })

  it('fails on an invalid order', async () => {
    backend.seed({orders: [{...order, paymentStatus: 'refunded' as never}], users: [user]})
    await expect(getOrder('5', {fetch})).rejects.toThrow(expect.objectContaining({
      message: 'Invalid order record: has invalid fields: paymentStatus',
      code: 'invalid-record',
    }))
  })

  it('fails when its user is not found', async () => {
    backend.seed({orders: [order], users: []})
    await expect(getOrder('5', {fetch})).rejects.toThrow(expect.objectContaining({
      message: 'User "2" is not found',
      code: 'not-found',
    }))
  })
})

describe('saveOrder', () => {
  it('puts the order as JSON, referencing its user by id', async () => {
    backend.seed({orders: [order], users: [user]})
    let put: {body: unknown, contentType: string | null} | undefined
    network.events.on('request:start', async ({request}) => {
      put = {body: await request.clone().json(), contentType: request.headers.get('Content-Type')}
    })

    const saved = await saveOrder({...order, shippingAddress: 'Lviv', user}, {fetch})

    expect(put).toEqual({body: {...order, shippingAddress: 'Lviv'}, contentType: 'application/json'})
    expect(backend.orders[0]?.shippingAddress).toBe('Lviv')
    expect(saved).toEqual({...order, shippingAddress: 'Lviv', updatedDate: backend.orders[0]?.updatedDate, user})
  })

  it('fails on an invalid saved order', async () => {
    network.use(http.put('*/api/orders/:id', () => HttpResponse.json({...order, updatedDate: 'yesterday'})))

    await expect(saveOrder({...order, user}, {fetch})).rejects.toThrow(expect.objectContaining({
      message: 'Invalid order record: has invalid fields: updatedDate',
      code: 'invalid-record',
    }))
  })
})

describe('removeOrder', () => {
  it('deletes the order', async () => {
    backend.seed({orders: [order]})
    const requests = recordRequests()

    await removeOrder('5', {fetch})

    expect(requests).toEqual(['DELETE /api/orders/5'])
    expect(backend.orders).toEqual([])
  })
})

describe('failing requests', () => {
  it('fail as the backend tells', async () => {
    await expect(getOrder('404', {fetch})).rejects.toThrow(expect.objectContaining({
      constructor: ApiError,
      message: 'Order "404" is not found',
      code: 'not-found',
    }))
  })

  it('fail when the backend answers without telling why', async () => {
    network.use(http.delete('*/api/orders/:id', () =>
      new HttpResponse('Bad Gateway', {status: 502, statusText: 'Bad Gateway'})))
    await expect(removeOrder('1', {fetch})).rejects.toThrow(expect.objectContaining({
      message: 'The backend failed with 502 Bad Gateway',
      code: 'backend-failure',
    }))
  })

  it('fail when the backend cannot be reached', async () => {
    network.use(http.put('*/api/orders/:id', () => HttpResponse.error()))
    await expect(saveOrder({...order, user}, {fetch})).rejects.toThrow(expect.objectContaining({
      message: 'The backend is unreachable',
      code: 'unreachable',
    }))
  })
})
