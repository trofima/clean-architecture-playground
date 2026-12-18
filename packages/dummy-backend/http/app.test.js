import {assert} from 'chai'
import {OrderRecordStub} from '@clean-architecture-playground/domain/test-fixtures'
import {BackendMock, setupHttpApp} from './test-fixtures.js'

suite('http app', () => {
  const assertJson = async (response, status, body) => {
    assert.equal(response.status, status)
    assert.include(response.headers.get('content-type'), 'application/json')
    assert.deepEqual(await response.json(), body)
  }

  suite('list orders', () => {
    test('pass the requested page', async () => {
      const {backend, request} = setupHttpApp()
      await request('/api/orders?offset=5&limit=20')
      assert.deepEqual(backend.listOrders.lastCall, [{offset: 5, limit: 20}])
    })

    test('pass first ten orders by default', async () => {
      const {backend, request} = setupHttpApp()
      await request('/api/orders')
      assert.deepEqual(backend.listOrders.lastCall, [{offset: 0, limit: 10}])
    })

    test('pass numbers for the backend to judge', async () => {
      const {backend, request} = setupHttpApp()
      await request('/api/orders?offset=-1&limit=1.5')
      assert.deepEqual(backend.listOrders.lastCall, [{offset: -1, limit: 1.5}])
    })

    ;[['offset', ''], ['limit', 'many'], ['limit', '0x10'], ['offset', '1e3']].forEach(([name, value]) => {
      test(`reject query values, which are not numbers: ${name}=${JSON.stringify(value)}`, async () => {
        const {backend, request} = setupHttpApp()

        await assertJson(await request(`/api/orders?${name}=${value}`), 400, {
          message: `Query parameter "${name}" must be a number`,
          code: 'invalid-query-parameter',
        })
        assert.isFalse(backend.listOrders.called)
      })
    })
  })

  suite('get order', () => {
    test('pass the id from path', async () => {
      const {backend, request} = setupHttpApp()
      await request('/api/orders/a%2F1')
      assert.deepEqual(backend.getOrder.lastCall, ['a/1'])
    })
  })

  suite('save order', () => {
    test('pass the id from path and the order from body', async () => {
      const {backend, request} = setupHttpApp()
      const order = OrderRecordStub.make({id: '1'})
      await request('/api/orders/1', {method: 'PUT', body: order})
      assert.deepEqual(backend.saveOrder.lastCall, [{id: '1', order}])
    })

    test('reject invalid json', async () => {
      const {backend, request} = setupHttpApp()
      await assertJson(await request('/api/orders/1', {method: 'PUT', body: '{order'}), 400, {
        message: 'Request body is not valid JSON',
        code: 'invalid-json',
      })
      assert.isFalse(backend.saveOrder.called)
    })

    test('reject too large body', async () => {
      const {backend, request} = setupHttpApp()
      await assertJson(await request('/api/orders/1', {method: 'PUT', body: `"${'a'.repeat(1024 * 1024)}"`}), 400, {
        message: 'Request body is too large',
        code: 'body-too-large',
      })
      assert.isFalse(backend.saveOrder.called)
    })
  })

  suite('remove order', () => {
    test('pass the id from path', async () => {
      const {backend, request} = setupHttpApp()
      await request('/api/orders/1', {method: 'DELETE'})
      assert.deepEqual(backend.removeOrder.lastCall, ['1'])
    })
  })

  suite('get users', () => {
    test('pass the ids from query', async () => {
      const {backend, request} = setupHttpApp()
      await request('/api/users?ids=1,2')
      assert.deepEqual(backend.getUsers.lastCall, [['1', '2']])
    })

    test('pass no ids, when none are given', async () => {
      const {backend, request} = setupHttpApp()
      await request('/api/users?ids=')
      assert.deepEqual(backend.getUsers.lastCall, [[]])
    })
  })

  suite('get user', () => {
    test('pass the id from path', async () => {
      const {backend, request} = setupHttpApp()
      await request('/api/users/1')
      assert.deepEqual(backend.getUser.lastCall, ['1'])
    })
  })

  suite('view model', () => {
    test('answer the presented status and body as json', async () => {
      const {request} = setupHttpApp()
      await assertJson(await request('/api/orders/1'), 200, BackendMock.order)
    })

    test('answer the presented status without body, when there is none', async () => {
      const {request} = setupHttpApp()
      const response = await request('/api/orders/1', {method: 'DELETE'})
      assert.equal(response.status, 204)
      assert.equal(await response.text(), '')
    })

    test('present each request through its own presenter', async () => {
      const {request} = setupHttpApp()
      assert.equal((await request('/api/orders/1', {method: 'DELETE'})).status, 204)
      assert.equal((await request('/api/orders/1')).status, 200)
    })
  })

  suite('failures', () => {
    const silenceConsoleError = async (fn) => {
      const originalConsoleError = console.error
      console.error = () => {}
      try {
        await fn()
      } finally {
        console.error = originalConsoleError
      }
    }

    test('answer internal error to a failed use case, without its details', () => silenceConsoleError(async () => {
      const {backend, request} = setupHttpApp()
      backend.getOrder.fails(new Error('secret details'))
      await assertJson(await request('/api/orders/1'), 500, {message: 'The backend failed to handle the request', code: 'internal'})
    }))

    test('answer not found to unknown routes', async () => {
      const {request} = setupHttpApp()
      await assertJson(await request('/api/products'), 404, {message: 'No GET /api/products here', code: 'route-not-found'})
      await assertJson(await request('/api/orders', {method: 'POST'}), 404, {message: 'No POST /api/orders here', code: 'route-not-found'})
    })
  })

  suite('cors', () => {
    test('allow any origin', async () => {
      const {request} = setupHttpApp()
      const response = await request('/api/users/1', {headers: {Origin: 'http://localhost:4200'}})
      assert.equal(response.headers.get('access-control-allow-origin'), '*')
    })

    test('answer preflight requests', async () => {
      const {request} = setupHttpApp()
      const response = await request('/api/orders/1', {
        method: 'OPTIONS',
        headers: {Origin: 'http://localhost:4200', 'Access-Control-Request-Method': 'PUT', 'Access-Control-Request-Headers': 'Content-Type'},
      })
      assert.equal(response.status, 204)
      assert.include(response.headers.get('access-control-allow-methods'), 'PUT')
      assert.include(response.headers.get('access-control-allow-headers'), 'Content-Type')
    })
  })

  test('answer after the latency', async () => {
    const {request} = setupHttpApp({latency: 50})
    const start = Date.now()
    await request('/api/users/1')
    assert.isAtLeast(Date.now() - start, 45)
  })
})
