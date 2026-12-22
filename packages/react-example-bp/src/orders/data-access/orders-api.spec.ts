import {HttpResponse, type JsonBodyType} from 'msw'
import {describe, expect, it} from 'vitest'
import {answerOnce, backend, failOnce, holdResponse, recordRequests, unreachableOnce} from '@/testing/backend'
import {makeOrder, makeOrderDto, makeUser} from '@/testing/fixtures'
import {BackendError, describeFailure, getOrder, getUser, isUnreachable, listOrders, removeOrder, saveOrder} from './orders-api'

const catchError = (promise: Promise<unknown>) => promise.then(() => undefined, (error: unknown) => error as Error)

const json = (body: JsonBodyType) => () => HttpResponse.json(body)

const fetchUser = (id: string) => getUser(id)

describe('orders api', () => {
  describe('listOrders', () => {
    it('lists a page of orders with the names of their users, fetched once each', async () => {
      backend.seed({
        orders: [
          makeOrderDto({id: '1', user: 'u1', sum: 10}),
          makeOrderDto({id: '2', user: 'u2', sum: 20}),
          makeOrderDto({id: '3', user: 'u1', sum: 30}),
          makeOrderDto({id: '4', user: 'u2', sum: 40}),
        ],
        users: [makeUser({id: 'u1', name: 'Alice'}), makeUser({id: 'u2', name: 'Bob'})],
      })
      const requests = recordRequests()

      const page = await listOrders({offset: 1, limit: 2})

      expect(requests).toEqual(['GET /api/orders?offset=1&limit=2', 'GET /api/users?ids=u2,u1'])
      expect(page).toEqual({
        total: 4,
        list: [
          {id: '2', createdDate: '2024-01-01T10:30:00.000Z', sum: 20, paymentStatus: 'unpaid', fulfillmentStatus: 'pending', userName: 'Bob'},
          {id: '3', createdDate: '2024-01-01T10:30:00.000Z', sum: 30, paymentStatus: 'unpaid', fulfillmentStatus: 'pending', userName: 'Alice'},
        ],
        users: [makeUser({id: 'u1', name: 'Alice'}), makeUser({id: 'u2', name: 'Bob'})],
      })
    })

    it('leaves the user name out for a user the backend does not know', async () => {
      backend.seed({orders: [makeOrderDto({user: 'gone'})], users: []})

      const page = await listOrders({offset: 0, limit: 10})

      expect(page.list[0]?.userName).toBeUndefined()
    })

    it('asks for no users for an empty page', async () => {
      const requests = recordRequests()

      const page = await listOrders({offset: 20, limit: 10})

      expect(page).toEqual({total: 12, list: [], users: []})
      expect(requests).toEqual(['GET /api/orders?offset=20&limit=10'])
    })

    ;([
      {description: 'a page that is not an object', page: 'page', message: 'Invalid order page record: is not an object'},
      {description: 'a page with invalid fields', page: {total: 1.5, list: 'orders'}, message: 'Invalid order page record: has invalid fields: total, list'},
      {description: 'a page whose total is less than its list', page: {total: 0, list: [makeOrderDto()]}, message: 'Invalid order page record: total is less than list length'},
      {
        description: 'a page with an invalid order, named by its first invalid one',
        page: {total: 3, list: [makeOrderDto(), {...makeOrderDto(), sum: -1, createdDate: 'yesterday'}, {...makeOrderDto(), shippingAddress: ' '}]},
        message: 'Invalid order record: has invalid fields: createdDate, sum',
      },
    ]).forEach(({description, page, message}) => {
      it(`rejects ${description}`, async () => {
        answerOnce('get', '/orders', json(page))

        const error = await catchError(listOrders({offset: 0, limit: 10}))

        expect(error).toBeInstanceOf(BackendError)
        expect(error).toMatchObject({message, code: 'invalid-record'})
      })
    })

    ;([
      {description: 'users that are not a list', users: {list: []}, message: 'Invalid user records: is not a list'},
      {description: 'an invalid user', users: [{id: '1', name: 7}], message: 'Invalid user record: has invalid fields: name, billingAddress'},
    ]).forEach(({description, users, message}) => {
      it(`rejects ${description}`, async () => {
        answerOnce('get', '/users', json(users))

        const error = await catchError(listOrders({offset: 0, limit: 10}))

        expect(error).toMatchObject({message, code: 'invalid-record'})
      })
    })
  })

  describe('getOrder', () => {
    it('gets an order by its encoded id with its user, leaving unknown fields out', async () => {
      backend.seed({orders: [makeOrderDto({id: 'a/b', user: 'u/1'})], users: [makeUser({id: 'u/1', name: 'Ada'})]})
      answerOnce('get', '/orders/:id', json({...makeOrderDto({id: 'a/b', user: 'u/1'}), secret: 'hidden'}))
      const requests = recordRequests()

      const order = await getOrder('a/b', fetchUser)

      expect(requests).toEqual(['GET /api/orders/a%2Fb', 'GET /api/users/u%2F1'])
      expect(order).toEqual(makeOrder({id: 'a/b', user: makeUser({id: 'u/1', name: 'Ada'})}))
    })

    it('takes the order user from the given lookup', async () => {
      const cached = makeUser({id: '1', name: 'Cached'})
      const requests = recordRequests()

      const order = await getOrder('1', async () => cached)

      expect(order.user).toBe(cached)
      expect(requests).toEqual(['GET /api/orders/1'])
    })

    it('rejects an invalid order or user', async () => {
      answerOnce('get', '/orders/:id', json({...makeOrderDto(), fulfillmentStatus: 'lost'}))
      expect(await catchError(getOrder('1', fetchUser))).toMatchObject({
        message: 'Invalid order record: has invalid fields: fulfillmentStatus',
        code: 'invalid-record',
      })

      answerOnce('get', '/users/:id', json(null))
      expect(await catchError(getOrder('1', fetchUser))).toMatchObject({
        message: 'Invalid user record: is not an object',
        code: 'invalid-record',
      })
    })
  })

  describe('saveOrder', () => {
    it('puts the order with its user id, answering with it as saved', async () => {
      const order = makeOrder({id: '7', shippingAddress: 'New St'})
      const requests = recordRequests()

      const saved = await saveOrder(order)

      expect(requests).toEqual(['PUT /api/orders/7'])
      const stored = backend.orders.find(({id}) => id === '7')
      expect(stored).toMatchObject({...makeOrderDto({id: '7', shippingAddress: 'New St'}), updatedDate: expect.any(String)})
      expect(saved).toEqual({...order, updatedDate: stored?.updatedDate})
    })

    it('rejects an invalid saved order', async () => {
      answerOnce('put', '/orders/:id', json({...makeOrderDto({id: '7'}), updatedDate: 'yesterday'}))

      expect(await catchError(saveOrder(makeOrder({id: '7'})))).toMatchObject({
        message: 'Invalid order record: has invalid fields: updatedDate',
        code: 'invalid-record',
      })
    })
  })

  describe('removeOrder', () => {
    it('deletes the order, answered with no content', async () => {
      await expect(removeOrder('7')).resolves.toBeUndefined()

      expect(backend.orders.map(({id}) => id)).not.toContain('7')
    })
  })

  describe('failures', () => {
    it('tells the backend\'s own failures by their message and code', async () => {
      expect(await catchError(getOrder('999', fetchUser))).toMatchObject({message: 'Order "999" is not found', code: 'not-found'})

      failOnce('delete', '/orders/:id', 409, {message: 'Conflict'})
      expect(await catchError(removeOrder('1'))).toMatchObject({message: 'Conflict', code: undefined})
    })

    it('tells a failure without a message by its status', async () => {
      answerOnce('get', '/users/:id', () => new HttpResponse('Bad Gateway', {status: 502, statusText: 'Bad Gateway'}))

      expect(await catchError(getUser('1'))).toMatchObject({
        message: 'The backend failed with 502 Bad Gateway',
        code: 'backend-failure',
      })
    })

    it('tells an unreachable backend', async () => {
      unreachableOnce('get', '/users/:id')

      const error = await catchError(getUser('1'))

      expect(error).toMatchObject({message: 'The backend is unreachable', code: 'unreachable'})
      expect(isUnreachable(error)).toBe(true)
      expect(isUnreachable(new BackendError('Conflict'))).toBe(false)
    })

    it('lets a cancelled request through as is', async () => {
      holdResponse('get', '/users/:id')
      const leaving = new AbortController()
      const reason = new DOMException('Left the page', 'AbortError')

      const pending = catchError(getUser('1', leaving.signal))
      leaving.abort(reason)

      expect(await pending).toBe(reason)
    })
  })

  describe('describeFailure', () => {
    it('describes a failure by its message, with its code when it has one', () => {
      expect(describeFailure(new BackendError('Not found', {code: 'not-found'}))).toBe('Not found (not-found)')
      expect(describeFailure(new BackendError('Conflict'))).toBe('Conflict')
      expect(describeFailure(new Error('Broken'))).toBe('Broken')
    })
  })
})
