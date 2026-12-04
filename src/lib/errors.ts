import { StatusCodes } from 'http-status-codes';

/**
 * Domain errors.
 *
 * Lives in `lib/` rather than the service layer so controllers can map a
 * failure to its meaning without importing downward into services - and so
 * nothing has to match on `Error.message` strings to tell a missing row from a
 * duplicate one.
 */
export class DomainError extends Error {
  constructor(
    message: string,
    public readonly code: string,
    public readonly httpStatus: number,
  ) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class NotFoundError extends DomainError {
  constructor(message: string) {
    super(message, 'NOT_FOUND', StatusCodes.NOT_FOUND);
  }
}

export class ConflictError extends DomainError {
  constructor(message: string) {
    super(message, 'CONFLICT', StatusCodes.CONFLICT);
  }
}

export class UnauthorizedError extends DomainError {
  constructor(message = 'Authentication required') {
    super(message, 'UNAUTHORIZED', StatusCodes.UNAUTHORIZED);
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = 'Access denied') {
    super(message, 'FORBIDDEN', StatusCodes.FORBIDDEN);
  }
}

export class BadRequestError extends DomainError {
  constructor(message: string) {
    super(message, 'BAD_REQUEST', StatusCodes.BAD_REQUEST);
  }
}

export class TooManyRequestsError extends DomainError {
  constructor(
    message: string,
    /** Seconds until the caller's window resets. */
    public readonly retryAfterSeconds: number,
  ) {
    super(message, 'TOO_MANY_REQUESTS', StatusCodes.TOO_MANY_REQUESTS);
  }
}
