import {afterEach, assert, describe, it, vi} from 'vitest'
import {UserStoreError} from '@clean-architecture-playground/core'
import {HttpUserStore} from './http-user-store'

describe('HttpUserStore', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('fetches multiple users by comma-separated ids', async () => {
    const users = [{id: '1', name: 'Alice', billingAddress: '123 Main'}]
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(users), {status: 200}))
    vi.stubGlobal('fetch', fetchMock)

    const store = new HttpUserStore('http://localhost:3001/api')
    const result = await store.getUsers(['1', '2'])

    assert.deepEqual(result, users)
    assert.equal(fetchMock.mock.calls[0]?.[0], 'http://localhost:3001/api/users?ids=1%2C2')
  })

  it('wraps backend failures into UserStoreError', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({message: 'User missing', code: 'not-found'}), {status: 404}),
    ))

    const store = new HttpUserStore('http://localhost:3001/api')
    try {
      await store.getUser('404')
      assert.fail('Expected getUser to reject')
    } catch (error) {
      assert.instanceOf(error, UserStoreError)
      assert.equal((error as UserStoreError).message, 'User missing')
      assert.equal((error as UserStoreError).code, 'not-found')
    }
  })
})
