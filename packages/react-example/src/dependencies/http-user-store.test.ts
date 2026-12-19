import {afterEach, assert, describe, it, vi} from 'vitest'
import {UserStoreError} from '@clean-architecture-playground/core'
import {HttpUserStore} from './http-user-store'

describe('HttpUserStore', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches users by comma-separated ids', async () => {
    const users = [{id: '1', name: 'Alice', billingAddress: '123 St'}]
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(users), {status: 200, headers: {'Content-Type': 'application/json'}}),
    )
    const store = new HttpUserStore('/api')

    const result = await store.getUsers(['1', '2'])

    assert.deepEqual(result, users)
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/api/users?ids=1%2C2')
  })

  it('turns failures into UserStoreError', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({message: 'User missing', code: 'not-found'}), {status: 404}),
    )
    const store = new HttpUserStore('/api')

    const error = await store.getUser('99').catch((caught: unknown) => caught)

    assert.instanceOf(error, UserStoreError)
    assert.equal((error as UserStoreError).message, 'User missing')
    assert.equal((error as UserStoreError).code, 'not-found')
  })
})
