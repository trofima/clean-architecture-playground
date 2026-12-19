import {http, HttpResponse} from 'msw'
import type {OrderRecord, User} from '#lib/api/schemas.ts'
import {makeOrderRecords, users} from './data.ts'

// An in-memory stand-in for the dummy backend, answering its API as it does (see ../dummy-backend/README.md)
export const backend = {
  orders: [] as OrderRecord[],
  users: [] as User[],

  // 12 orders of 3 users by default
  seed({orders = makeOrderRecords(12), users: seededUsers = users}: {orders?: OrderRecord[], users?: User[]} = {}) {
    backend.orders = structuredClone(orders)
    backend.users = structuredClone(seededUsers)
  },
}

const notFound = (what: string, id: string) =>
  HttpResponse.json({message: `${what} "${id}" is not found`, code: 'not-found'}, {status: 404})

const findOrder = (id: string) => backend.orders.find((order) => order.id === id)

// Relative to any origin: the app asks /api on its own origin
export const handlers = [
  http.get('*/api/orders', ({request}) => {
    const params = new URL(request.url).searchParams
    const offset = Number(params.get('offset') ?? 0)
    const limit = Number(params.get('limit') ?? 10)
    return HttpResponse.json({list: backend.orders.slice(offset, offset + limit), total: backend.orders.length})
  }),
  http.get<{id: string}>('*/api/orders/:id', ({params: {id}}) => {
    const order = findOrder(id)
    return order ? HttpResponse.json(order) : notFound('Order', id)
  }),
  http.put<{id: string}, OrderRecord>('*/api/orders/:id', async ({params: {id}, request}) => {
    if (!findOrder(id)) return notFound('Order', id)
    const saved = {...await request.json(), updatedDate: new Date().toISOString()}
    backend.orders = backend.orders.map((order) => order.id === id ? saved : order)
    return HttpResponse.json(saved)
  }),
  http.delete<{id: string}>('*/api/orders/:id', ({params: {id}}) => {
    if (!findOrder(id)) return notFound('Order', id)
    backend.orders = backend.orders.filter((order) => order.id !== id)
    return new HttpResponse(null, {status: 204})
  }),
  http.get('*/api/users', ({request}) => {
    const ids = new URL(request.url).searchParams.get('ids')?.split(',') ?? []
    return HttpResponse.json(backend.users.filter(({id}) => ids.includes(id)))
  }),
  http.get<{id: string}>('*/api/users/:id', ({params: {id}}) => {
    const user = backend.users.find((candidate) => candidate.id === id)
    return user ? HttpResponse.json(user) : notFound('User', id)
  }),
]
