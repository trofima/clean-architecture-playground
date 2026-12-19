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

// Core awaits its stores and cancels them with an AbortSignal.
// This sends the fetch request, honors the signal, and turns HTTP/network errors into core's store error.
export const send = async <T>(
  input: string,
  init: RequestInit,
  StoreError: StoreErrorClass,
  signal?: AbortSignal,
): Promise<T> => {
  signal?.throwIfAborted()
  let response: Response
  try {
    response = await fetch(input, {...init, signal})
  } catch (error) {
    signal?.throwIfAborted()
    throw new StoreError('The backend is unreachable', {code: 'unreachable', cause: error})
  }

  if (!response.ok) {
    const body = await response.json().catch(() => undefined) as {message?: unknown, code?: unknown} | undefined
    if (typeof body?.message === 'string')
      throw new StoreError(body.message, {
        code: typeof body.code === 'string' ? body.code : undefined,
      })
    throw new StoreError(`The backend failed with ${response.status} ${response.statusText}`, {
      code: 'backend-failure',
    })
  }

  if (response.status === 204) return undefined as T
  const text = await response.text()
  return (text ? JSON.parse(text) : undefined) as T
}
