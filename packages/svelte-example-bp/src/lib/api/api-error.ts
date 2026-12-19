// How a request to the backend fails: with the backend's message and code, or why it could not be asked
export class ApiError extends Error {
  readonly code?: string

  constructor(message: string, {code, cause}: {code?: string, cause?: unknown} = {}) {
    super(message, {cause})
    this.name = 'ApiError'
    this.code = code
  }
}

export const toApiError = (error: unknown) =>
  error instanceof ApiError ? error : new ApiError(error instanceof Error ? error.message : String(error))

// The message with its code, as the user reads it: Order "5" is not found (not-found)
export const describeError = ({message, code}: ApiError) => code ? `${message} (${code})` : message
