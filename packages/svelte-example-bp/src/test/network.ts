import {http} from 'msw'
import type {SetupWorker} from 'msw/browser'
import type {SetupServer} from 'msw/node'
import {deferred} from './deferred.ts'

type Network = SetupWorker | SetupServer
type Method = 'get' | 'put' | 'delete'

const held = new Set<() => void>()

// Lets every response still held go, so no request outlives its test
export const releaseHeldResponses = () => {
  held.forEach((release) => release())
  held.clear()
}

// Holds the next response to the request until released: then the backend answers it as it is by then
export const holdResponse = (network: Network, method: Method, path: string) => {
  const gate = deferred()
  held.add(gate.resolve)
  // Answering nothing passes the request on to the backend's handler
  network.use(http[method](path, async () => {
    await gate.promise
  }, {once: true}))
  return gate.resolve
}

// The requests made, as method, path and query
export const recordRequests = (network: Network) => {
  const requests: string[] = []
  network.events.on('request:start', ({request}) => {
    const {pathname, search} = new URL(request.url)
    requests.push(`${request.method} ${pathname}${decodeURIComponent(search)}`)
  })
  return requests
}
