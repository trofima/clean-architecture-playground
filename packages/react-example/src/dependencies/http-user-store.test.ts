import {afterEach, assert, describe, it, vi} from 'vitest'
import {UserStoreError} from '@clean-architecture-playground/core'
import {HttpUserStore} from './http-user-store'

const users = [
  {id: '1', name: 'Alice', billingAddress: '123 St'},
  {id: '2', name: 'Bob', billingAddress: '456 Ave'},
]

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}})

describe('HttpUserStore', () => {
  afterEach(() => vi.restoreAllMocks())

  it('gets a user by URL-encoded id', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(users[0]))
    const store = new HttpUserStore('/backend')

    assert.deepEqual(await store.getUser('a b'), users[0])
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/backend/users/a%20b')
  })

  it('fetches users by comma-separated ids and forwards abort signal', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(users))
    const {signal} = new AbortController()
    const store = new HttpUserStore()

    const result = await store.getUsers(['1', '2'], {signal})

    assert.deepEqual(result, users)
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/api/users?ids=1%2C2')
    assert.strictEqual(fetchSpy.mock.calls[0]?.[1]?.signal, signal)
  })

  it('turns backend failures into UserStoreError', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({message: 'User missing', code: 'not-found'}, 404))
    const store = new HttpUserStore('/api')

    const error = await store.getUser('99').catch((caught: unknown) => caught) as UserStoreError

    assert.instanceOf(error, UserStoreError)
    assert.equal(error.message, 'User missing')
    assert.equal(error.code, 'not-found')
  })

  it('turns network failures into unreachable UserStoreError', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('network down'))
    const store = new HttpUserStore('/api')

    const error = await store.getUsers(['1']).catch((caught: unknown) => caught) as UserStoreError
    assert.instanceOf(error, UserStoreError)
    assert.equal(error.code, 'unreachable')
  })
})
