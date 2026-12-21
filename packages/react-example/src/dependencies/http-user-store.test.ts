import {afterEach, assert, describe, it, vi} from 'vitest'
import {UserStoreError} from '@clean-architecture-playground/core'
import {HttpUserStore} from './http-user-store'
import {makeQueryClient} from './query-client'

describe('HttpUserStore', () => {
  afterEach(() => vi.restoreAllMocks())

  it('gets a user by URL-encoded id', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(users[0]))
    const store = makeStore('/backend')

    assert.deepEqual(await store.getUser('a b'), users[0])
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/backend/users/a%20b')
  })

  it('serves a fetched user from the cache', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(users[0]))
    const store = makeStore()

    await store.getUser('1')
    assert.deepEqual(await store.getUser('1'), users[0])
    assert.equal(fetchSpy.mock.calls.length, 1)
  })

  it('fetches users by comma-separated ids, every time they are asked for', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => json(users))
    const store = makeStore()

    assert.deepEqual(await store.getUsers(['1', '2']), users)
    await store.getUsers(['1', '2'])
    assert.equal(fetchSpy.mock.calls[0]?.[0], '/api/users?ids=1%2C2')
    assert.equal(fetchSpy.mock.calls.length, 2)
  })

  it('caches each user fetched in a batch for getting it by id', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(json(users))
    const store = makeStore()

    await store.getUsers(['1', '2'])
    assert.deepEqual(await store.getUser('2'), users[1])
    assert.equal(fetchSpy.mock.calls.length, 1)
  })

  it('turns backend failures into UserStoreError', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(json({message: 'User missing', code: 'not-found'}, 404))
    const store = makeStore()

    const error = await store.getUser('99').catch((caught: unknown) => caught) as UserStoreError

    assert.instanceOf(error, UserStoreError)
    assert.equal(error.message, 'User missing')
    assert.equal(error.code, 'not-found')
  })

  it('turns network failures into unreachable UserStoreError once retries run out', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('network down'))
    const store = makeStore()

    const error = await store.getUsers(['1']).catch((caught: unknown) => caught) as UserStoreError
    assert.instanceOf(error, UserStoreError)
    assert.equal(error.code, 'unreachable')
    assert.equal(fetchSpy.mock.calls.length, 3)
  })

  it('rejects with the abort reason when aborted', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation((_, init) => new Promise((_, reject) => {
      init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))
    }))
    const leaving = new AbortController()

    const pending = makeStore().getUsers(['1'], {signal: leaving.signal})
    leaving.abort(new DOMException('Left the page', 'AbortError'))

    const error = await pending.catch((caught: unknown) => caught) as Error
    assert.equal(error.message, 'Left the page')
  })
})

const users = [
  {id: '1', name: 'Alice', billingAddress: '123 St'},
  {id: '2', name: 'Bob', billingAddress: '456 Ave'},
]

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}})

const makeStore = (baseUrl?: string) => new HttpUserStore(makeQueryClient({retryDelay: 0}), baseUrl)
