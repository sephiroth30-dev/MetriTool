export class AppError extends Error {
  constructor(
    public code: string,
    message: string,
    public statusCode: number = 400
  ) {
    super(message)
    this.name = 'AppError'
  }
}

export class NotImplementedError extends AppError {
  constructor(message = 'Not implemented') {
    super('NOT_IMPLEMENTED', message, 501)
  }
}

export function toApiError(err: unknown): { error: { code: string; message: string } } {
  if (err instanceof AppError) {
    return { error: { code: err.code, message: err.message } }
  }
  return { error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' } }
}
