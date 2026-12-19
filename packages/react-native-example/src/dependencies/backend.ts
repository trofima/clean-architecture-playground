import {Platform} from 'react-native'

export const resolveBackendUrl = (
  envUrl = process.env.EXPO_PUBLIC_API_URL,
  os = Platform.OS,
): string => {
  if (envUrl) return envUrl.replace(/\/+$/, '')
  return os === 'android' ? 'http://10.0.2.2:3001/api' : 'http://localhost:3001/api'
}

export const BACKEND_URL = resolveBackendUrl()

type StoreErrorClass = new (message: string, options?: {code?: string, cause?: unknown}) => Error
type ErrorBody = {message?: unknown, code?: unknown}

// Core awaits its stores and cancels them with an AbortSignal (passed in init).
// This sends the fetch request, lets a cancellation through as is, and turns HTTP/network errors into core's store error.
export const send = async <T>(url: string, init: RequestInit, StoreError: StoreErrorClass): Promise<T> => {
  const response = await fetch(url, init).catch((error: unknown) => {
    init.signal?.throwIfAborted()
    throw new StoreError('The backend is unreachable', {code: 'unreachable', cause: error})
  })
  if (!response.ok) throw await toStoreError(response, StoreError)

  // The backend answers with JSON, except 204 No Content (removing an order), which has no body
  return response.status === 204 ? undefined as T : response.json() as Promise<T>
}

const toStoreError = async (response: Response, StoreError: StoreErrorClass) => {
  const {message, code} = (await response.json().catch(() => null) ?? {}) as ErrorBody
  return typeof message === 'string'
    ? new StoreError(message, {code: typeof code === 'string' ? code : undefined})
    : new StoreError(`The backend failed with ${response.status} ${response.statusText}`, {code: 'backend-failure'})
}
