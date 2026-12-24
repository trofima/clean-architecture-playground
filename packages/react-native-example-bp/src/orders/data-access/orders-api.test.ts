import type {OrderDto} from './order'
import {createOrdersApi, HttpApiError, InvalidResponseError, toApiError} from './orders-api'

const sampleDto: OrderDto = {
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

const api = createOrdersApi('http://localhost:3001/api')
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {status})

afterEach(() => {
  jest.restoreAllMocks()
})

it('requests each user once per page and attaches names to matching orders', async () => {
  const request = jest.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(json({total: 12, list: [sampleDto, {...sampleDto, id: '2'}]}))
    .mockResolvedValueOnce(json([sampleUser]))

  const page = await api.listOrders({offset: 10, limit: 10})
  expect(page.total).toBe(12)
  expect(page.list.map(order => order.userName)).toEqual(['Alice', 'Alice'])
  expect(request.mock.calls.map(([url]) => url)).toEqual([
    'http://localhost:3001/api/orders?offset=10&limit=10',
    'http://localhost:3001/api/users?ids=u1',
  ])
})

it('skips the user request for an empty page', async () => {
  const request = jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(json({total: 0, list: []}))
  await expect(api.listOrders({offset: 0, limit: 10})).resolves.toEqual({total: 0, list: []})
  expect(request).toHaveBeenCalledTimes(1)
})

it('passes cancellation through both order and user lookups', async () => {
  const {signal} = new AbortController()
  const request = jest.spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(json({...sampleDto, user: 'u/1'}))
    .mockResolvedValueOnce(json({...sampleUser, id: 'u/1'}))
  expect((await api.getOrder('a/b', signal)).user.name).toBe('Alice')
  expect(request.mock.calls).toEqual([
    ['http://localhost:3001/api/orders/a%2Fb', {signal}],
    ['http://localhost:3001/api/users/u%2F1', {signal}],
  ])
})

it('sends just the user ID and merges the saved order with the full user', async () => {
  const saved = {...sampleDto, shippingAddress: 'Updated'}
  const request = jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(json(saved))
  const result = await api.saveOrder({...sampleDto, user: sampleUser})
  expect(request).toHaveBeenCalledWith('http://localhost:3001/api/orders/1', expect.objectContaining({method: 'PUT'}))
  expect(JSON.parse(String(request.mock.calls[0]?.[1]?.body))).toEqual(sampleDto)
  expect(result).toEqual({...saved, user: sampleUser})
})

it('deletes an encoded order ID and accepts an empty 204 response', async () => {
  const request = jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response(null, {status: 204}))
  await expect(api.removeOrder('a/b')).resolves.toBeUndefined()
  expect(request).toHaveBeenCalledWith('http://localhost:3001/api/orders/a%2Fb', {method: 'DELETE'})
})

it('identifies invalid fields in malformed order pages', async () => {
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(json({total: -1, list: []}))
  const result = api.listOrders({offset: 0, limit: 10})
  await expect(result).rejects.toBeInstanceOf(InvalidResponseError)
  await expect(result.catch(toApiError)).resolves.toMatchObject({code: 'invalid-response', message: expect.stringContaining('total')})
})

it('preserves the backend error code and message', async () => {
  const failure = {message: 'Order not found', code: 'not-found'}
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(json(failure, 404))
  const result = api.getOrder('999')
  await expect(result).rejects.toBeInstanceOf(HttpApiError)
  await expect(result.catch(toApiError)).resolves.toEqual(failure)
})

it('reports the HTTP status when the server does not send JSON', async () => {
  jest.spyOn(globalThis, 'fetch').mockResolvedValueOnce(new Response('Offline', {status: 503}))
  await expect(api.getOrder('1')).rejects.toMatchObject({status: 503, message: expect.stringContaining('503')})
})

it('distinguishes an unreachable backend from a cancelled request', async () => {
  const failure = new Error('Request interrupted')
  jest.spyOn(globalThis, 'fetch').mockRejectedValue(failure)
  await expect(api.getOrder('1')).rejects.toMatchObject({code: 'unreachable'})
  const controller = new AbortController()
  controller.abort()
  await expect(api.getOrder('1', controller.signal)).rejects.toBe(failure)
})
