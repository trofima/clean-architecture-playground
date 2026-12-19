// Where the dummy backend answers: the dev server proxies /api to it (see vite.config.js)
export const backendUrl = '/api'

// Asks the dummy backend with the given fetch and answers with the JSON body, if there is one.
// Fails with the store's error, as the backend tells it ({message, code}) or as the network fails.
// An aborted request fails with the abort reason, as fetch does.
export const requestJson = async (fetch, url, {StoreError, signal, method = 'GET', body}) => {
  const response = await fetch(url, {
    method,
    signal,
    headers: body ? {'Content-Type': 'application/json'} : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }).catch((error) => {
    throw signal?.aborted ? error : new StoreError('The backend is unreachable', {code: 'unreachable', cause: error})
  })
  if (response.ok) return response.status === 204 ? undefined : response.json()
  // A failure may come from elsewhere, not as JSON: from the dev proxy, when the backend is down
  const failure = await response.json().catch(() => undefined)
  throw typeof failure?.message === 'string'
    ? new StoreError(failure.message, {code: failure.code})
    : new StoreError(`The backend failed with ${response.status} ${response.statusText}`.trim(), {code: 'backend-failure'})
}
