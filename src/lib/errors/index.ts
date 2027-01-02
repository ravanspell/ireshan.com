import { StatusCodes } from 'http-status-codes';
import type { ErrorCode } from './codes';

/**
 * Domain errors: one class per kind of failure, each with its HTTP status.
 *
 * Throw the class for the failure with a message and, from a module that has
 * codes, the code for this exact failure (like NestJS's `errorCode`):
 *
 * ```ts
 * throw new ConflictError('A post with this slug already exists', {
 *   errorCode: POST_ERRORS.SLUG_TAKEN,
 * });
 * ```
 *
 * The failure result carries that code, or the class's category (`CONFLICT`)
 * when the throw gave none, and the class's status.
 *
 * Lives in `lib/` rather than the service layer so controllers and the
 * frontend can tell failures apart without importing downward into services,
 * and without matching on `Error.message` strings. Pure (no Node or Next
 * APIs), so the browser imports it too.
 */

export * from './codes';

/** The code a failure carries when its throw gave no `errorCode`: its class's category. */
export type ErrorCategory =
  'NOT_FOUND' | 'CONFLICT' | 'UNAUTHORIZED' | 'FORBIDDEN' | 'BAD_REQUEST' | 'TOO_MANY_REQUESTS';

/** What a failure's `code` may hold: a listed code, or an error class's category. */
export type AnyErrorCode = ErrorCode | ErrorCategory;

/** What every domain error takes after its message. */
export interface DomainErrorOptions {
  /** This failure's code from its module's list (`./codes`), e.g. `POST_ERRORS.SLUG_TAKEN`. */
  errorCode?: ErrorCode;
}

export class DomainError extends Error {
  /** The throw's `errorCode`, else the class's category. */
  public readonly code: AnyErrorCode;

  constructor(
    message: string,
    category: ErrorCategory,
    public readonly httpStatus: number,
    options: DomainErrorOptions = {},
  ) {
    super(message);
    this.name = this.constructor.name;
    this.code = options.errorCode ?? category;
  }
}

export class NotFoundError extends DomainError {
  constructor(message: string, options?: DomainErrorOptions) {
    super(message, 'NOT_FOUND', StatusCodes.NOT_FOUND, options);
  }
}

export class ConflictError extends DomainError {
  constructor(message: string, options?: DomainErrorOptions) {
    super(message, 'CONFLICT', StatusCodes.CONFLICT, options);
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = 'Authentication required', options?: DomainErrorOptions) {
    super(message, 'UNAUTHORIZED', StatusCodes.UNAUTHORIZED, options);
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = 'Access denied', options?: DomainErrorOptions) {
    super(message, 'FORBIDDEN', StatusCodes.FORBIDDEN, options);
  }
}

export class BadRequestError extends DomainError {
  constructor(message: string, options?: DomainErrorOptions) {
    super(message, 'BAD_REQUEST', StatusCodes.BAD_REQUEST, options);
  }
}

export class TooManyRequestsError extends DomainError {
  constructor(
    message: string,
    /** Seconds until the caller's window resets. */
    public readonly retryAfterSeconds: number,
    options?: DomainErrorOptions,
  ) {
    super(message, 'TOO_MANY_REQUESTS', StatusCodes.TOO_MANY_REQUESTS, options);
  }
}
