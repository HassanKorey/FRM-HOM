import type { ApiErrorBody, ErrorCode } from '@/types/api';

export type ClientErrorCode = ErrorCode | 'NETWORK_ERROR' | 'NOT_IMPLEMENTED' | (string & {});

/** Every failed API call throws this, with the contract's error shape. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ClientErrorCode;
  readonly fields?: Record<string, string>;

  constructor(status: number, code: ClientErrorCode, message: string, fields?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fields = fields;
  }

  static network(): ApiError {
    return new ApiError(0, 'NETWORK_ERROR', "We couldn't reach FarmToHome. Check your connection and try again.");
  }
}

const FALLBACK: Record<number, [ErrorCode, string]> = {
  401: ['UNAUTHENTICATED', 'Please sign in to continue.'],
  403: ['FORBIDDEN', 'You do not have permission to do this.'],
  404: ['NOT_FOUND', 'We could not find what you were looking for.'],
  409: ['CONFLICT', 'This conflicts with something that already exists.'],
  413: ['FILE_TOO_LARGE', 'That file is too large.'],
  415: ['UNSUPPORTED_FILE_TYPE', 'That file type is not supported.'],
  422: ['VALIDATION_ERROR', 'Please correct the highlighted fields.'],
  429: ['RATE_LIMITED', 'Too many attempts. Please wait a minute and try again.'],
};

function isErrorBody(x: unknown): x is ApiErrorBody {
  if (typeof x !== 'object' || x === null || !('error' in x)) return false;
  const e = (x as { error: unknown }).error;
  return typeof e === 'object' && e !== null && typeof (e as { code?: unknown }).code === 'string';
}

/** Build an ApiError from a status and (possibly non-JSON) body. */
export function toApiError(status: number, body: unknown): ApiError {
  if (isErrorBody(body)) {
    const { code, message, fields } = body.error;
    return new ApiError(status, code, message || FALLBACK[status]?.[1] || 'Something went wrong.', fields);
  }
  const [code, message] = FALLBACK[status] ?? ['SERVER_ERROR', 'Something went wrong. Please try again.'];
  return new ApiError(status, code, message);
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}

/** A short, human message for any thrown value. */
export function errorMessage(e: unknown): string {
  if (isApiError(e)) return e.message;
  return 'Something went wrong. Please try again.';
}
