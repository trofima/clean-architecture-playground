// Any failure the user is told about carries a message and, when known, a code
export class ApiError extends Error {
  readonly code?: string

  constructor(message: string, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
  }

  static invalidRecord(name: string, reason: string) {
    return new ApiError(`Invalid ${name} record: ${reason}`, 'invalid-record')
  }
}

export interface ErrorInfo {
  message: string
  code?: string
}

export const toErrorInfo = (error: unknown): ErrorInfo => error instanceof Error
  ? {message: error.message, code: (error as {code?: string}).code}
  : {message: String(error)}
