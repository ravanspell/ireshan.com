import { StatusCodes } from 'http-status-codes';
import { revalidatePath } from 'next/cache';
import { unstable_rethrow } from 'next/navigation';
import { ZodError, type z } from 'zod';

import {
  DomainError,
  SYSTEM_ERRORS,
  TooManyRequestsError,
  type AnyErrorCode,
  type ErrorCode,
} from '@lib/errors';

/**
 * What every controller method returns to its Server Action, and the action
 * to the browser. A failure is returned rather than thrown, because an error
 * thrown on the server reaches the browser with its message stripped.
 */
export type ControllerResult<T> =
  | { success: true; data: T }
  | {
      success: false;
      /** The message for the user. Absent when the failure is only field errors. */
      error?: string;
      /** Messages for input that failed its schema, one per field, keyed by field name. */
      errors?: Record<string, string>;
      /**
       * Which failure this is: the throw's `errorCode` (`PST-C-0001`, see
       * `@lib/errors`), or its error class's category (`CONFLICT`,
       * `UNAUTHORIZED`…) when it gave none. Absent only on hand-built failures.
       */
      code?: AnyErrorCode;
      /**
       * The status of the failure's kind, from its error class (400 for input
       * that fails a schema, 500 for an unexpected error). Informational: a
       * Server Action answers HTTP 200 either way, and the frontend goes by `code`.
       */
      httpStatus?: number;
      /** Seconds until the rate-limit window resets (`TooManyRequestsError`). */
      retryAfterSeconds?: number;
      /**
       * The id the server logged an unexpected error (`SYS-S-0001`) under, for
       * a user to quote.
       */
      ref?: string;
    };

/** A failed result: the `success: false` half of `ControllerResult`. */
export type Failure = Extract<ControllerResult<never>, { success: false }>;

/** Where a caught error came from, and what to say if it wasn't expected. */
export interface FailureContext {
  /** Prefixes the log line, e.g. `PostController` or `PostController.deleteDraft`. */
  source: string;
  /** Sent in place of an unexpected error's own message. Default: `SYS-S-0001`'s. */
  fallbackMessage?: string;
  /** The code for input that fails a schema. Default: `SYS-V-0001`. */
  validationCode?: ErrorCode;
}

/**
 * The base of every controller. A controller is what a Server Action calls:
 * it checks access (`@Authenticated()`), checks input, calls its services,
 * and turns the outcome into a {@link ControllerResult}. It never throws a
 * failure to the action.
 *
 * - `run()` runs a call and wraps its outcome in a result.
 * - `runValidated()` parses input with a Zod schema first, then does the same.
 * - `revalidate()` clears cached pages after a write.
 */
export abstract class BaseController {
  /**
   * The code for input that fails a schema. A module's controller sets its
   * own from its list, e.g. `POST_ERRORS.INVALID_INPUT`.
   */
  protected readonly validationCode: ErrorCode = SYSTEM_ERRORS.INVALID_INPUT.code;

  /**
   * The failure result for any caught error. This is the one place that
   * decides what a failure looks like. `run()` and `@Authenticated()` both
   * come here, so a refusal, a bad input and a crash look the same wherever
   * they started.
   *
   * Next.js signals `redirect()`, `notFound()` and dynamic rendering (e.g.
   * `cookies()` during a build) by throwing, so those are rethrown: call this
   * from a `catch` block and let it throw.
   *
   * - `DomainError` (`ConflictError`, `NotFoundError`…): its message, code and
   *   status, plus `retryAfterSeconds` for a rate limit.
   * - `ZodError`: field errors under `validationCode`, as `runValidated` gives them.
   * - Anything else is unexpected: `SYS-S-0001` with the fallback message and
   *   a `ref`. The error itself is logged under that ref and never sent, as
   *   its message may expose a driver's or a library's internals.
   *
   * @example
   * ```ts
   * BaseController.toFailureResult(
   *   new ConflictError('A post with this slug already exists', {
   *     errorCode: POST_ERRORS.SLUG_TAKEN,
   *   }),
   *   { source: 'PostController' },
   * );
   * // { success: false, error: 'A post with this slug already exists', code: 'PST-C-0001', httpStatus: 409 }
   * ```
   */
  public static toFailureResult(error: unknown, context: FailureContext): Failure {
    unstable_rethrow(error);

    if (error instanceof ZodError) {
      return validationFailure(error, context.validationCode ?? SYSTEM_ERRORS.INVALID_INPUT.code);
    }

    if (error instanceof DomainError) {
      const failure: Failure = {
        success: false,
        error: error.message,
        code: error.code,
        httpStatus: error.httpStatus,
      };
      if (error instanceof TooManyRequestsError) {
        failure.retryAfterSeconds = error.retryAfterSeconds;
      }
      return failure;
    }

    const message = context.fallbackMessage ?? SYSTEM_ERRORS.UNEXPECTED.message;
    const ref = newRef();
    console.error(
      `[${context.source}]`,
      `Unexpected error (${SYSTEM_ERRORS.UNEXPECTED.code}, ref ${ref}): ${message}`,
      error,
    );
    return {
      success: false,
      error: message,
      code: SYSTEM_ERRORS.UNEXPECTED.code,
      httpStatus: StatusCodes.INTERNAL_SERVER_ERROR,
      ref,
    };
  }

  /**
   * Runs `fn` and wraps its outcome in a {@link ControllerResult}. Whatever it
   * throws goes through {@link BaseController.handleError}.
   *
   * @example
   * ```ts
   * getDraftPosts() {
   *   return this.run('Failed to fetch drafts', () => this.postService.getDraftPosts());
   * }
   * ```
   */
  protected async run<T>(
    fallbackMessage: string,
    fn: () => Promise<T>,
  ): Promise<ControllerResult<T>> {
    try {
      return { success: true, data: await fn() };
    } catch (error) {
      // Next.js signals (redirect, notFound, dynamic rendering) are rethrown in here.
      return this.handleError(error, fallbackMessage);
    }
  }

  /**
   * Parses `input` with `schema`, then runs `fn` with the parsed value, as
   * `run()` does. Input that fails the schema comes back as field `errors`
   * under this controller's `validationCode`, and `fn` doesn't run.
   *
   * @example
   * ```ts
   * upsertPost(input: unknown) {
   *   return this.runValidated(upsertPostSchema, input, 'Failed to save post', (data) =>
   *     this.postService.upsertPost(data),
   *   );
   * }
   * ```
   */
  protected async runValidated<S extends z.ZodType, T>(
    schema: S,
    input: unknown,
    fallbackMessage: string,
    fn: (data: z.output<S>) => Promise<T>,
  ): Promise<ControllerResult<T>> {
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      return validationFailure(parsed.error, this.validationCode);
    }
    return this.run(fallbackMessage, () => fn(parsed.data));
  }

  /** Clears the cached render of each path, so the next request sees the write. */
  protected revalidate(...paths: string[]): void {
    for (const path of paths) revalidatePath(path);
  }

  /**
   * {@link BaseController.toFailureResult} for this controller: its class name
   * on the log line, its `validationCode`, and `fallbackMessage` sent in
   * place of an unexpected error's own message.
   */
  protected handleError(error: unknown, fallbackMessage: string): Failure {
    return BaseController.toFailureResult(error, {
      source: this.constructor.name,
      fallbackMessage,
      validationCode: this.validationCode,
    });
  }
}

/**
 * The failure for input that failed its schema, under `code`. Each field
 * gets its first issue's message in `errors`, keyed by the top-level field.
 *
 * When every issue has a field, there is no `error`: a form shows each
 * message on its input. An issue with no field (the input as a whole was
 * wrong, or an object-level `refine`) has nowhere to go on a form, so
 * `SYS-V-0001`'s message is set as `error` to say something was wrong.
 */
function validationFailure(error: ZodError, code: ErrorCode): Failure {
  const errors: Record<string, string> = {};
  let unplaced = false;
  for (const issue of error.issues) {
    const field = issue.path[0];
    if (field === undefined) {
      unplaced = true;
    } else {
      errors[String(field)] ??= issue.message;
    }
  }

  return {
    success: false,
    ...(unplaced && { error: SYSTEM_ERRORS.INVALID_INPUT.message }),
    errors,
    code,
    httpStatus: StatusCodes.BAD_REQUEST,
  };
}

/**
 * A short id to find a logged error by: 8 hex characters, short enough for a
 * user to read out, and unique enough to find in the logs.
 */
function newRef(): string {
  return globalThis.crypto.randomUUID().slice(0, 8);
}
