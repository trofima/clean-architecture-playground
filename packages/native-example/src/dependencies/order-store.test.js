import {assert} from 'chai'
import {OrderStoreError} from '@clean-architecture-playground/core'
import {HttpOrderStore} from './order-store.js'

suite('HttpOrderStore', () => {
  test('get an order by its id', async () => {
    const fetch = makeFakeFetch(() => json(order))
    const store = new HttpOrderStore(fetch, '/backend')

    assert.deepEqual(await store.getOrder('a b'), order)
    assert.deepEqual(fetch.requests, [{url: '/backend/orders/a%20b', method: 'GET', body: undefined}])
  })

  test('list a page of orders', async () => {
    const fetch = makeFakeFetch(() => json({list: [order], total: 11}))
    const store = new HttpOrderStore(fetch, '/backend')

    assert.deepEqual(await store.listOrders({offset: 10, limit: 5}), {list: [order], total: 11})
    assert.equal(fetch.requests[0].url, '/backend/orders?offset=10&limit=5')
  })

  test('save an order as json, answering with it as saved', async () => {
    const savedOrder = {...order, updatedDate: '2024-01-01T00:00:00.000Z'}
    const fetch = makeFakeFetch(() => json(savedOrder))
    const store = new HttpOrderStore(fetch, '/backend')

    assert.deepEqual(await store.saveOrder(order), savedOrder)
    assert.deepEqual(fetch.requests, [{url: '/backend/orders/5', method: 'PUT', body: order}])
    assert.equal(fetch.headers[0]['Content-Type'], 'application/json')
  })

  test('remove an order', async () => {
    const fetch = makeFakeFetch(() => new Response(null, {status: 204}))
    const store = new HttpOrderStore(fetch, '/backend')

    assert.isUndefined(await store.removeOrder('5'))
    assert.deepEqual(fetch.requests, [{url: '/backend/orders/5', method: 'DELETE', body: undefined}])
  })

  test('ask the dummy backend at /api by default', async () => {
    const fetch = makeFakeFetch(() => json(order))

    await new HttpOrderStore(fetch).getOrder('5')
    assert.equal(fetch.requests[0].url, '/api/orders/5')
  })

  test('fail as the backend tells', async () => {
    const store = new HttpOrderStore(makeFakeFetch(() => json({message: 'Order "5" is not found', code: 'not-found'}, 404)))

    const error = await store.getOrder('5').catch((reason) => reason)
    assert.instanceOf(error, OrderStoreError)
    assert.equal(error.message, 'Order "5" is not found')
    assert.equal(error.code, 'not-found')
  })

  test('fail when the backend answers without telling why', async () => {
    const store = new HttpOrderStore(makeFakeFetch(() => new Response('Bad Gateway', {status: 502, statusText: 'Bad Gateway'})))

    const error = await store.removeOrder('5').catch((reason) => reason)
    assert.instanceOf(error, OrderStoreError)
    assert.equal(error.message, 'The backend failed with 502 Bad Gateway')
    assert.equal(error.code, 'backend-failure')
  })

  test('fail when the backend cannot be reached', async () => {
    const store = new HttpOrderStore(makeFakeFetch(() => Promise.reject(new TypeError('Failed to fetch'))))

    const error = await store.saveOrder(order).catch((reason) => reason)
    assert.instanceOf(error, OrderStoreError)
    assert.equal(error.message, 'The backend is unreachable')
    assert.equal(error.code, 'unreachable')
  })

  test('let fetch cancel the request when aborted, failing with the abort reason', async () => {
    const abortController = new AbortController()
    const fetch = makeFakeFetch((_, {signal}) => new Promise((_, reject) =>
      signal.addEventListener('abort', () => reject(signal.reason))))
    const store = new HttpOrderStore(fetch)

    const answer = store.listOrders({offset: 0, limit: 10}, {signal: abortController.signal})
    abortController.abort(new DOMException('Left the page', 'AbortError'))

    assert.equal((await answer.catch((reason) => reason)).message, 'Left the page')
  })
})

// Mimics fetch: records requests and answers them with the given responder
const makeFakeFetch = (respond) => {
  const fetch = async (url, init) => {
    fetch.requests.push({url, method: init.method, body: init.body && JSON.parse(init.body)})
    fetch.headers.push(init.headers ?? {})
    return respond(url, init)
  }
  fetch.requests = []
  fetch.headers = []
  return fetch
}

const json = (body, status = 200) => new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}})

const order = {
  id: '5',
  createdDate: '2023-01-29T08:00:00.000Z',
  updatedDate: '2023-02-03T08:00:00.000Z',
  user: '5',
  sum: 395.95,
  paymentStatus: 'paid',
  fulfillmentStatus: 'fulfilled',
  shippingAddress: 'Ukraine, Melitopol, Sonyachna St, 23',
}
