import {ApiError} from './api-error.ts'

// Where the dummy backend answers: the dev server proxies /api to it (see vite.config.ts)
export const apiUrl = '/api'

export interface RequestOptions {
  fetch?: typeof globalThis.fetch
  signal?: AbortSignal
}

// Asks the backend and answers with the JSON body, if there is one. Fails with an ApiError, as the backend tells it
// ({message, code}) or as the network fails. An aborted request fails with the abort reason, as fetch does.
export const requestJson = async (
  url: string,
  {fetch = globalThis.fetch, signal, method = 'GET', body}: RequestOptions & {method?: string, body?: unknown} = {},
): Promise<unknown> => {
  const response = await fetch(url, {
    method,
    signal,
    headers: body ? {'Content-Type': 'application/json'} : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }).catch((error: unknown) => {
    throw signal?.aborted ? error : new ApiError('The backend is unreachable', {code: 'unreachable', cause: error})
  })
  if (response.ok) return response.status === 204 ? undefined : response.json()
  // A failure may come from elsewhere, not as JSON: from the dev proxy, when the backend is down
  const failure = await response.json().catch(() => undefined)
  throw typeof failure?.message === 'string'
    ? new ApiError(failure.message, {code: failure.code})
    : new ApiError(`The backend failed with ${response.status} ${response.statusText}`.trim(), {code: 'backend-failure'})
}
