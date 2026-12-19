import {afterEach, describe, expect, it, vi} from 'vitest'
import {OrderStoreError} from '@clean-architecture-playground/core'
import {HttpOrderStore} from './http-order-store'

describe('HttpOrderStore', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('lists orders with offset and limit query params', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({total: 1, list: []}), {status: 200}),
    )
    vi.stubGlobal('fetch', fetchMock)

    const store = new HttpOrderStore('http://localhost:3001/api')
    const page = await store.listOrders({offset: 10, limit: 5})

    expect(page).toEqual({total: 1, list: []})
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/orders?offset=10&limit=5', expect.anything())
  })

  it('turns HTTP error payloads into OrderStoreError with code', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(
      new Response(JSON.stringify({message: 'Order "999" is not found', code: 'not-found'}), {status: 404}),
    ))

    const store = new HttpOrderStore('http://localhost:3001/api')
    const failure = store.getOrder('999')
    await expect(failure).rejects.toBeInstanceOf(OrderStoreError)
    await expect(failure).rejects.toMatchObject({message: 'Order "999" is not found', code: 'not-found'})
  })

  it('turns network failures into unreachable OrderStoreError', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    const store = new HttpOrderStore('http://localhost:3001/api')
    const failure = store.removeOrder('1')
    await expect(failure).rejects.toBeInstanceOf(OrderStoreError)
    await expect(failure).rejects.toMatchObject({code: 'unreachable'})
  })
})
