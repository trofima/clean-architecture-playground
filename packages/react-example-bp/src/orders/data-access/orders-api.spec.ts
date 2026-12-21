import {afterEach, describe, expect, it, vi} from 'vitest'
import {makeOrderDto, makeUser} from '@/testing/fixtures'
import {createOrdersApi, HttpApiError, InvalidResponseError, toApiError, UnreachableError} from './orders-api'

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}})

describe('ordersApi', () => {
  afterEach(() => vi.restoreAllMocks())

  describe('listOrders', () => {
    it('lists orders and resolves deduplicated user names in order of appearance', async () => {
      const controller = new AbortController()
      const fetchSpy = vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(jsonResponse({
          total: 30,
          list: [
            makeOrderDto({id: '1', user: 'u1', sum: 10}),
            makeOrderDto({id: '2', user: 'u2', sum: 20}),
            makeOrderDto({id: '3', user: 'u1', sum: 30}),
          ],
        }))
        .mockResolvedValueOnce(jsonResponse([
          makeUser({id: 'u1', name: 'Alice'}),
          makeUser({id: 'u2', name: 'Bob'}),
        ]))

      const api = createOrdersApi('/custom')
      const page = await api.listOrders({offset: 20, limit: 3}, controller.signal)

      expect(fetchSpy).toHaveBeenNthCalledWith(1, '/custom/orders?offset=20&limit=3', {signal: controller.signal})
      expect(fetchSpy).toHaveBeenNthCalledWith(2, '/custom/users?ids=u1%2Cu2', {signal: controller.signal})
      expect(page).toEqual({
        total: 30,
        list: [
          {
            id: '1',
            createdDate: '2024-01-01T10:30:00.000Z',
            sum: 10,
            paymentStatus: 'unpaid',
            fulfillmentStatus: 'pending',
            userName: 'Alice',
          },
          {
            id: '2',
            createdDate: '2024-01-01T10:30:00.000Z',
            sum: 20,
            paymentStatus: 'unpaid',
            fulfillmentStatus: 'pending',
            userName: 'Bob',
          },
          {
            id: '3',
            createdDate: '2024-01-01T10:30:00.000Z',
            sum: 30,
            paymentStatus: 'unpaid',
            fulfillmentStatus: 'pending',
            userName: 'Alice',
          },
        ],
        users: [makeUser({id: 'u1', name: 'Alice'}), makeUser({id: 'u2', name: 'Bob'})],
      })
    })

    it('leaves userName undefined when user is missing from response', async () => {
      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(jsonResponse({total: 1, list: [makeOrderDto({user: 'gone'})]}))
        .mockResolvedValueOnce(jsonResponse([]))

      const page = await createOrdersApi('/api').listOrders({offset: 0, limit: 10})

      expect(page.list[0]?.userName).toBeUndefined()
    })

    it('does not fetch users for an empty page', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(jsonResponse({total: 10, list: []}))

      const page = await createOrdersApi('/api').listOrders({offset: 10, limit: 10})

      expect(page).toEqual({total: 10, list: [], users: []})
      expect(fetchSpy).toHaveBeenCalledTimes(1)
    })
  })

  describe('getOrder', () => {
    it('fetches order and user with encoded ids, strips unknown fields, and forwards signal', async () => {
      const controller = new AbortController()
      const dto = makeOrderDto({id: 'a/b', user: 'u/1'})
      const user = makeUser({id: 'u/1', name: 'Ada'})
      const fetchSpy = vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(jsonResponse({...dto, secret: 'ignore'}))
        .mockResolvedValueOnce(jsonResponse({...user, password: 'ignore'}))

      const order = await createOrdersApi('/api').getOrder('a/b', controller.signal)

      expect(fetchSpy).toHaveBeenNthCalledWith(1, '/api/orders/a%2Fb', {signal: controller.signal})
      expect(fetchSpy).toHaveBeenNthCalledWith(2, '/api/users/u%2F1', {signal: controller.signal})
      const {user: _userId, ...rest} = dto
      expect(order).toEqual({...rest, user})
    })
  })

  describe('saveOrder', () => {
    it('sends PUT with user id reference and returns saved order merged with user', async () => {
      const user = makeUser({id: 'u1'})
      const dto = makeOrderDto({id: '7', user: 'u1', shippingAddress: 'New St'})
      const {user: _userId, ...orderFields} = dto
      const fetchSpy = vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(jsonResponse({...dto, updatedDate: '2025-05-05T05:05:05.000Z'}))

      const saved = await createOrdersApi('/api').saveOrder({...orderFields, user})

      expect(fetchSpy).toHaveBeenCalledWith('/api/orders/7', {
        method: 'PUT',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({...orderFields, user: 'u1'}),
      })
      expect(saved).toEqual({...orderFields, updatedDate: '2025-05-05T05:05:05.000Z', user})
    })
  })

  describe('removeOrder', () => {
    it('sends DELETE and handles 204 No Content and empty 200 responses', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(new Response(null, {status: 204}))
        .mockResolvedValueOnce(new Response('', {status: 200}))

      const api = createOrdersApi('/api')
      await expect(api.removeOrder('7')).resolves.toBeUndefined()
      await expect(api.removeOrder('8')).resolves.toBeUndefined()

      expect(fetchSpy).toHaveBeenNthCalledWith(1, '/api/orders/7', {method: 'DELETE'})
      expect(fetchSpy).toHaveBeenNthCalledWith(2, '/api/orders/8', {method: 'DELETE'})
    })
  })

  describe('error handling and validation', () => {
    it('rejects malformed order pages listing unique invalid fields', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonResponse({
        total: 1.5,
        list: [makeOrderDto(), {...makeOrderDto(), sum: -1, paymentStatus: 'refunded', createdDate: 'yesterday'}],
      }))

      const error = await createOrdersApi('/api').listOrders({offset: 0, limit: 2}).catch((e: unknown) => e)

      expect(error).toBeInstanceOf(InvalidResponseError)
      expect((error as InvalidResponseError).message).toBe(
        'Invalid order page: has invalid fields: total, list.1.createdDate, list.1.sum, list.1.paymentStatus',
      )
      expect(toApiError(error)).toEqual({
        message: 'Invalid order page: has invalid fields: total, list.1.createdDate, list.1.sum, list.1.paymentStatus',
        code: 'invalid-response',
      })
    })

    it('rejects pages where total is less than list length', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonResponse({
        total: 1,
        list: [makeOrderDto({id: '1'}), makeOrderDto({id: '2'})],
      }))

      await expect(createOrdersApi('/api').listOrders({offset: 0, limit: 2})).rejects.toThrow(
        'Invalid order page: has invalid fields: total',
      )
    })

    it('rejects malformed users list', async () => {
      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(jsonResponse({total: 1, list: [makeOrderDto()]}))
        .mockResolvedValueOnce(jsonResponse([{id: 'u1', name: 7}]))

      await expect(createOrdersApi('/api').listOrders({offset: 0, limit: 1})).rejects.toThrow(
        'Invalid users: has invalid fields: 0.name, 0.billingAddress',
      )
    })

    it('takes the order user from the given lookup instead of fetching it', async () => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonResponse(makeOrderDto({id: '1', user: 'u7'})))
      const cachedUser = makeUser({id: 'u7', name: 'Cached'})
      const getUser = vi.fn().mockResolvedValue(cachedUser)

      const order = await createOrdersApi('/api').getOrder('1', undefined, getUser)

      expect(order.user).toEqual(cachedUser)
      expect(getUser).toHaveBeenCalledWith('u7')
      expect(fetchSpy).toHaveBeenCalledTimes(1)
    })

    it('rejects malformed order or null user (root path) on getOrder', async () => {
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonResponse({...makeOrderDto(), fulfillmentStatus: 'lost'}))
      await expect(createOrdersApi('/api').getOrder('1')).rejects.toThrow(
        'Invalid order: has invalid fields: fulfillmentStatus',
      )

      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(jsonResponse(makeOrderDto()))
        .mockResolvedValueOnce(jsonResponse(null))
      await expect(createOrdersApi('/api').getOrder('1')).rejects.toThrow(
        'Invalid user: has invalid fields: (root)',
      )
    })

    it('rejects malformed saved order response', async () => {
      const {user: _u, ...fields} = makeOrderDto()
      vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(jsonResponse({...fields, user: 'u1', updatedDate: 'bad'}))

      await expect(createOrdersApi('/api').saveOrder({...fields, user: makeUser()})).rejects.toThrow(
        'Invalid order: has invalid fields: updatedDate',
      )
    })

    it('parses JSON API error responses with and without code', async () => {
      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(jsonResponse({message: 'Order "999" is not found', code: 'not-found'}, 404))
        .mockResolvedValueOnce(jsonResponse({message: 'Conflict'}, 409))

      const api = createOrdersApi('/api')
      const err1 = await api.getOrder('999').catch((e: unknown) => e)
      const err2 = await api.getOrder('1').catch((e: unknown) => e)

      expect(err1).toBeInstanceOf(HttpApiError)
      expect((err1 as HttpApiError).status).toBe(404)
      expect(toApiError(err1)).toEqual({message: 'Order "999" is not found', code: 'not-found'})
      expect(toApiError(err2)).toEqual({message: 'Conflict', code: undefined})
    })

    it('falls back to status text when HTTP error body is non-JSON or lacks message', async () => {
      vi.spyOn(globalThis, 'fetch')
        .mockResolvedValueOnce(new Response('Bad Gateway', {status: 502, statusText: 'Bad Gateway'}))
        .mockResolvedValueOnce(jsonResponse({error: 'oops'}, 500))

      const api = createOrdersApi('/api')
      const err1 = await api.getOrder('1').catch((e: unknown) => e)
      const err2 = await api.getOrder('2').catch((e: unknown) => e)

      expect(toApiError(err1)).toEqual({message: 'Request failed with 502 Bad Gateway', code: undefined})
      expect(toApiError(err2).message).toContain('Request failed with 500')
    })

    it('turns network failures into UnreachableError', async () => {
      vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('Failed to fetch'))

      const error = await createOrdersApi('/api').getUser('1').catch((e: unknown) => e)

      expect(error).toBeInstanceOf(UnreachableError)
      expect(toApiError(error)).toEqual({message: 'The backend is unreachable', code: 'unreachable'})
    })

    it('lets an abort through as is', async () => {
      const controller = new AbortController()
      const reason = new DOMException('Left the page', 'AbortError')
      vi.spyOn(globalThis, 'fetch').mockImplementationOnce(async () => {
        controller.abort(reason)
        throw reason
      })

      await expect(createOrdersApi('/api').getUser('1', controller.signal)).rejects.toBe(reason)
    })

    it('normalizes generic Error and non-Error values via toApiError', () => {
      expect(toApiError(new Error('Network down'))).toEqual({message: 'Network down'})
      expect(toApiError('plain string')).toEqual({message: 'plain string'})
    })
  })
})
