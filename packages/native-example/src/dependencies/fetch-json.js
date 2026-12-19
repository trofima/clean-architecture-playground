// Sends a request to the dummy backend with the Fetch API and answers with its JSON body, if any.
// Fails with the store's error: as the backend tells it ({message, code}), or as the network does.
// An aborted request fails with the abort reason, as fetch does.
export const fetchJson = async (fetch, url, {StoreError, signal, method = 'GET', body}) => {
  const response = await fetch(url, {
    method,
    signal,
    headers: body && {'Content-Type': 'application/json'},
    body: JSON.stringify(body),
  }).catch((error) => {
    throw signal?.aborted ? error : new StoreError('The backend is unreachable', {code: 'unreachable', cause: error})
  })
  // The backend answers with JSON, except for 204 No Content
  if (response.ok) return response.status === 204 ? undefined : response.json()
  // A failure may come from elsewhere (the dev proxy, when the backend is down), not as JSON
  const failure = await response.json().catch(() => undefined)
  throw failure?.message
    ? new StoreError(failure.message, {code: failure.code})
    : new StoreError(`The backend failed with ${response.status} ${response.statusText}`.trim(), {code: 'backend-failure'})
}
