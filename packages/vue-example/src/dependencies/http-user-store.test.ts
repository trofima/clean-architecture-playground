import {afterEach, assert, describe, it, vi} from 'vitest'
import {UserStoreError} from '@clean-architecture-playground/core'
import {HttpUserStore} from './http-user-store'

describe('HttpUserStore', () => {
  afterEach(() => vi.restoreAllMocks())

  it('fetches single user and multiple users with default URL and abort signal', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(Response.json(users[0]))
      .mockResolvedValueOnce(Response.json(users))
    const {signal} = new AbortController()
    const store = new HttpUserStore()

    assert.deepEqual(await store.getUser('a b'), users[0])
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/api/users/a%20b')

    assert.deepEqual(await store.getUsers(['1', '2'], {signal}), users)
    assert.equal(fetchSpy.mock.calls[1]?.[0], '/api/users?ids=1%2C2')
    assert.strictEqual(fetchSpy.mock.calls[1]?.[1]?.signal, signal)
  })

  it('converts backend and network failures into UserStoreError', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(Response.json({message: 'User missing', code: 'not-found'}, {status: 404}))
      .mockRejectedValueOnce(new TypeError('network down'))
    const store = new HttpUserStore('/api')

    const notFound = await store.getUser('99').catch((caught: unknown) => caught) as UserStoreError
    assert.instanceOf(notFound, UserStoreError)
    assert.equal(notFound.message, 'User missing')
    assert.equal(notFound.code, 'not-found')

    const netErr = await store.getUsers(['1']).catch((caught: unknown) => caught) as UserStoreError
    assert.instanceOf(netErr, UserStoreError)
    assert.equal(netErr.code, 'unreachable')
  })
})

const users = [
  {id: '1', name: 'Alice', billingAddress: '123 St'},
  {id: '2', name: 'Bob', billingAddress: '456 Ave'},
]
