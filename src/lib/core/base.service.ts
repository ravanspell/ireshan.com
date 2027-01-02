import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  TooManyRequestsError,
  UnauthorizedError,
  type DomainErrorOptions,
} from '@lib/errors';

// Re-exported so services can keep importing them from their base class.
export {
  DomainError,
  NotFoundError,
  ConflictError,
  UnauthorizedError,
  ForbiddenError,
  BadRequestError,
  TooManyRequestsError,
} from '@lib/errors';

export { Transactional, IsolationLevel } from './transactional.decorator';

/**
 * Base Service class
 * All service classes should extend this base class
 * Services contain business logic and orchestrate operations between repositories
 */
export abstract class BaseService {
  constructor() {}

  // ---------- Domain error helpers ----------
  //
  // Each throws its error class and hands `options` on to it, so a module that
  // has codes gives its code here:
  // `this.notFound('Post', { errorCode: POST_ERRORS.NOT_FOUND })`.

  protected notFound(entity: string, options?: DomainErrorOptions): never {
    throw new NotFoundError(`${entity} not found`, options);
  }

  protected conflict(message: string, options?: DomainErrorOptions): never {
    throw new ConflictError(message, options);
  }

  protected unauthorized(message?: string, options?: DomainErrorOptions): never {
    throw new UnauthorizedError(message, options);
  }

  protected badRequest(message: string, options?: DomainErrorOptions): never {
    throw new BadRequestError(message, options);
  }

  protected forbidden(message?: string, options?: DomainErrorOptions): never {
    throw new ForbiddenError(message, options);
  }

  protected tooManyRequests(
    message: string,
    retryAfterSeconds: number,
    options?: DomainErrorOptions,
  ): never {
    throw new TooManyRequestsError(message, retryAfterSeconds, options);
  }

  // ---------- Logging ----------

  private get logPrefix(): string {
    return `[${this.constructor.name}]`;
  }

  protected logInfo(message: string, meta?: Record<string, unknown>): void {
    if (meta) console.info(this.logPrefix, message, meta);
    else console.info(this.logPrefix, message);
  }

  protected logWarn(message: string, meta?: Record<string, unknown>): void {
    if (meta) console.warn(this.logPrefix, message, meta);
    else console.warn(this.logPrefix, message);
  }

  protected logError(message: string, error?: unknown): void {
    if (error !== undefined) console.error(this.logPrefix, message, error);
    else console.error(this.logPrefix, message);
  }
}
