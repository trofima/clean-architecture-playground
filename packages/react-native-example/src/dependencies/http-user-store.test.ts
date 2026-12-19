import {afterEach, describe, expect, it, vi} from 'vitest'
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

    expect(result).toEqual(users)
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/users?ids=1%2C2', expect.anything())
  })

  it('wraps backend failures into UserStoreError', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({message: 'User missing', code: 'not-found'}), {status: 404}),
    ))

    const store = new HttpUserStore('http://localhost:3001/api')
    const failure = store.getUser('404')
    await expect(failure).rejects.toBeInstanceOf(UserStoreError)
    await expect(failure).rejects.toMatchObject({message: 'User missing', code: 'not-found'})
  })
})
