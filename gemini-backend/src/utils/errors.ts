/**
 * Custom Error Classes
 * 
 * Structured error handling with HTTP status codes
 * and user-friendly error messages.
 */

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;
  public readonly code: string;

  constructor(
    message: string,
    statusCode: number = 500,
    code: string = 'INTERNAL_ERROR',
    isOperational: boolean = true
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.isOperational = isOperational;

    Error.captureStackTrace(this, this.constructor);
  }
}

// 400 Bad Request
export class BadRequestError extends AppError {
  constructor(message: string = 'Bad request', code: string = 'BAD_REQUEST') {
    super(message, 400, code);
  }
}

// 401 Unauthorized
export class UnauthorizedError extends AppError {
  constructor(message: string = 'Unauthorized', code: string = 'UNAUTHORIZED') {
    super(message, 401, code);
  }
}

// 403 Forbidden
export class ForbiddenError extends AppError {
  constructor(message: string = 'Forbidden', code: string = 'FORBIDDEN') {
    super(message, 403, code);
  }
}

// 404 Not Found
export class NotFoundError extends AppError {
  constructor(message: string = 'Resource not found', code: string = 'NOT_FOUND') {
    super(message, 404, code);
  }
}

// 429 Too Many Requests
export class RateLimitError extends AppError {
  constructor(
    message: string = 'Rate limit exceeded. Please try again later.',
    code: string = 'RATE_LIMIT_EXCEEDED'
  ) {
    super(message, 429, code);
  }
}

// 413 Payload Too Large
export class PayloadTooLargeError extends AppError {
  constructor(
    message: string = 'File too large',
    code: string = 'PAYLOAD_TOO_LARGE'
  ) {
    super(message, 413, code);
  }
}

// 415 Unsupported Media Type
export class UnsupportedMediaTypeError extends AppError {
  constructor(
    message: string = 'Unsupported file type',
    code: string = 'UNSUPPORTED_MEDIA_TYPE'
  ) {
    super(message, 415, code);
  }
}

// 500 Internal Server Error
export class InternalServerError extends AppError {
  constructor(
    message: string = 'Internal server error',
    code: string = 'INTERNAL_ERROR'
  ) {
    super(message, 500, code, false);
  }
}

// AI Service Error
export class AIServiceError extends AppError {
  constructor(
    message: string = 'AI service error',
    code: string = 'AI_SERVICE_ERROR',
    public readonly retryable: boolean = true
  ) {
    super(message, 503, code);
  }
}

// Validation Error
export class ValidationError extends AppError {
  public readonly details: Record<string, string[]>;

  constructor(
    message: string = 'Validation failed',
    details: Record<string, string[]> = {},
    code: string = 'VALIDATION_ERROR'
  ) {
    super(message, 400, code);
    this.details = details;
  }
}

// Error response for API
export interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
    retryable?: boolean;
  };
  timestamp: string;
  requestId: string;
}

// Format error for API response
export const formatErrorResponse = (
  error: AppError,
  requestId: string
): ErrorResponse => {
  return {
    success: false,
    error: {
      code: error.code,
      message: error.message,
      ...(error instanceof ValidationError && { details: error.details }),
      ...(error instanceof AIServiceError && { retryable: error.retryable }),
    },
    timestamp: new Date().toISOString(),
    requestId,
  };
};
