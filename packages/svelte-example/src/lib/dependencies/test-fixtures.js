import {vi} from 'vitest'

// Stands in for fetch: records the requests and answers them with the given responder
export const makeFetchMock = (respond) => vi.fn(async (url, init) => respond(url, init))

export const requestsOf = (fetch) => fetch.mock.calls.map(([url, {method, body}]) => ({
  url,
  method,
  body: body && JSON.parse(body),
}))

export const jsonResponse = (body, status = 200) =>
  new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json'}})
