import {Hono} from 'hono'
import * as v from 'valibot'
import {cors} from 'hono/cors'
import {bodyLimit} from 'hono/body-limit'
import {makeHttpPresenter} from './presenter.js'

// The backend's use cases over HTTP. Each request gets its own presenter, and a backend presenting through it:
// routes read the path, query and body for the use case, and answer with the view model it presented
export const makeHttpApp = ({makeBackend, latency = 0}) => {
  const app = new Hono()

  const serve = async (c, run) => {
    const presenter = makeHttpPresenter()
    await run(makeBackend(presenter))
    const {status, body} = presenter.viewModel
    return body === undefined ? c.body(null, status) : c.json(body, status)
  }

  // Any app on any port may call: this is a dummy backend for local examples
  app.use(cors({allowMethods: ['GET', 'PUT', 'DELETE'], allowHeaders: ['Content-Type']}))
  // Answers come after the latency, so apps can show their loading states
  app.use(async (_, next) => {
    await wait(latency)
    await next()
  })

  app.get('/api/orders', (c) => serve(c, (backend) => backend.listOrders({
    offset: readNumber(c, 'offset', 0),
    limit: readNumber(c, 'limit', 10),
  })))

  app.get('/api/orders/:id', (c) => serve(c, (backend) => backend.getOrder(c.req.param('id'))))

  app.put('/api/orders/:id', bodyLimit({maxSize: maxBodySize, onError: tooLarge}), async (c) => {
    const order = await readJson(c)
    return serve(c, (backend) => backend.saveOrder({id: c.req.param('id'), order}))
  })

  app.delete('/api/orders/:id', (c) => serve(c, (backend) => backend.removeOrder(c.req.param('id'))))

  app.get('/api/users', (c) => serve(c, (backend) => backend.getUsers(c.req.query('ids')?.split(',').filter(Boolean) ?? [])))

  app.get('/api/users/:id', (c) => serve(c, (backend) => backend.getUser(c.req.param('id'))))

  app.notFound((c) => c.json(failure(`No ${c.req.method} ${c.req.path} here`, 'route-not-found'), 404))

  app.onError((error, c) => {
    if (error instanceof RequestError) return c.json(failure(error.message, error.code), 400)
    console.error(error)
    return c.json(failure('The backend failed to handle the request', 'internal'), 500)
  })

  return app
}


const failure = (message, code) => ({message, code})

const maxBodySize = 1024 * 1024

// Whether a value reads as a number is the route's to check; what numbers are allowed is the use case's
const readNumber = (c, name, defaultValue) => {
  const value = c.req.query(name)
  if (value === undefined) return defaultValue
  if (!v.is(decimalSchema, value))
    throw new RequestError(`Query parameter "${name}" must be a number`, 'invalid-query-parameter')
  return Number(value)
}

const decimalSchema = v.pipe(v.string(), v.decimal())

const readJson = async (c) => {
  const text = await c.req.text()
  if (!text) return undefined
  try {
    return JSON.parse(text)
  } catch {
    throw new RequestError('Request body is not valid JSON', 'invalid-json')
  }
}

const tooLarge = (c) => c.json(failure('Request body is too large', 'body-too-large'), 400)

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

class RequestError extends Error {
  constructor(message, code) {
    super(message)
    this.code = code
  }
}
