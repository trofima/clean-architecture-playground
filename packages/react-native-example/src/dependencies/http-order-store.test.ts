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

  it('saves an order as JSON via PUT, answering with the order as saved', async () => {
    const order = {
      id: '5',
      createdDate: '2023-01-29T08:00:00.000Z',
      updatedDate: '2023-02-03T08:00:00.000Z',
      user: '5',
      sum: 395.95,
      paymentStatus: 'paid' as const,
      fulfillmentStatus: 'fulfilled' as const,
      shippingAddress: 'Ukraine, Melitopol, Sonyachna St, 23',
    }
    const savedOrder = {...order, updatedDate: '2024-01-01T00:00:00.000Z'}
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify(savedOrder), {status: 200}))
    vi.stubGlobal('fetch', fetchMock)

    const store = new HttpOrderStore('http://localhost:3001/api')

    expect(await store.saveOrder(order)).toEqual(savedOrder)
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:3001/api/orders/5', expect.objectContaining({
      method: 'PUT',
      body: JSON.stringify(order),
    }))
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
