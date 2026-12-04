import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  TooManyRequestsError,
  UnauthorizedError,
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

  protected notFound(entity: string, identifier?: string | number): never {
    const suffix = identifier !== undefined ? `: ${identifier}` : '';
    throw new NotFoundError(`${entity} not found${suffix}`);
  }

  protected conflict(message: string): never {
    throw new ConflictError(message);
  }

  protected unauthorized(message?: string): never {
    throw new UnauthorizedError(message);
  }

  protected badRequest(message: string): never {
    throw new BadRequestError(message);
  }

  protected forbidden(message?: string): never {
    throw new ForbiddenError(message);
  }

  protected tooManyRequests(message: string, retryAfterSeconds: number): never {
    throw new TooManyRequestsError(message, retryAfterSeconds);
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
