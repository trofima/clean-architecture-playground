import {http, HttpResponse, type JsonBodyType, type UnhandledFrameHandle} from 'msw'
import {setupWorker} from 'msw/browser'
import type {OrderDto, User} from '@/orders/data-access/order'
import {createDeferred, makeOrderDtos, users} from './fixtures'

// An in-memory stand-in for the dummy backend, answering its API as it does
export const backend = {
  orders: [] as OrderDto[],
  users: [] as User[],

  // 12 orders of 3 users by default
  seed({orders = makeOrderDtos(12), users: seededUsers = users}: {orders?: OrderDto[], users?: User[]} = {}) {
    backend.orders = structuredClone(orders)
    backend.users = structuredClone(seededUsers)
  },
}

const notFound = (what: string, id: string) =>
  HttpResponse.json({message: `${what} "${id}" is not found`, code: 'not-found'}, {status: 404})

const findOrder = (id: string) => backend.orders.find((order) => order.id === id)

// Relative to any origin: the app asks /api on its own origin
const handlers = [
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
  http.put<{id: string}, OrderDto>('*/api/orders/:id', async ({params: {id}, request}) => {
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

export const network = setupWorker(...handlers)

// A request to the backend that no handler answers fails the test: anything else (the app's own modules) goes on
export const onUnhandledFrame: UnhandledFrameHandle = ({frame, defaults}) => {
  const {request} = frame.data as {request?: Request}
  if (request && new URL(request.url).pathname.startsWith('/api/')) defaults.error()
}

type Method = 'get' | 'put' | 'delete'

const held = new Set<() => void>()

// Lets every response still held go, so no request outlives its test
export const releaseHeldResponses = () => {
  held.forEach((release) => release())
  held.clear()
}

// Holds the next response to the request until released: then the backend answers it as it is by then
export const holdResponse = (method: Method, path: string) => {
  const gate = createDeferred()
  held.add(gate.resolve)
  // Answering nothing passes the request on to the backend's handler
  network.use(http[method](`*/api${path}`, async () => {
    await gate.promise
  }, {once: true}))
  return gate.resolve
}

// Answers the next request with the given response instead of the backend
export const answerOnce = (method: Method, path: string, response: () => Response) => {
  network.use(http[method](`*/api${path}`, response, {once: true}))
}

export const failOnce = (method: Method, path: string, status = 500, body: JsonBodyType = {message: 'Backend failed', code: 'backend-error'}) =>
  answerOnce(method, path, () => HttpResponse.json(body, {status}))

export const unreachableOnce = (method: Method, path: string) =>
  answerOnce(method, path, () => HttpResponse.error())

// The requests made, as method, path and query
export const recordRequests = () => {
  const requests: string[] = []
  network.events.on('request:start', ({request}) => {
    const {pathname, search} = new URL(request.url)
    if (pathname.startsWith('/api/')) requests.push(`${request.method} ${pathname}${decodeURIComponent(search)}`)
  })
  return requests
}
