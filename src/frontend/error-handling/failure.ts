import type { ControllerResult, Failure } from '@lib/core/base.controller';
import { SYSTEM_ERRORS } from '@lib/errors';

/**
 * Client-side failure helpers.
 *
 * Server Actions return a `ControllerResult` instead of throwing, because an
 * error thrown on the server reaches the browser with its message stripped.
 * `orThrow` turns a failed result into an `ActionError` in the browser, where
 * the code and message are still intact, so a `catch` can hand it to
 * `useHandleError()`.
 */

/** A failed Server Action result. */
export type { Failure };

/** A failed action result, thrown. Created by `orThrow`. */
export class ActionError extends Error {
  constructor(public readonly failure: Failure) {
    super(failureMessage(failure));
    this.name = 'ActionError';
  }

  get code() {
    return this.failure.code;
  }
}

/**
 * The data of a successful result; throws `ActionError` for a failed one.
 *
 * @example
 * ```ts
 * try {
 *   const post = orThrow(await saveArticleAction(input));
 * } catch (error) {
 *   handleError(error);
 * }
 * ```
 */
export function orThrow<T>(result: ControllerResult<T>): T {
  if (result.success) return result.data;
  throw new ActionError(result);
}

/**
 * Browsers word a failed `fetch` differently: Chrome "Failed to fetch", Firefox
 * "NetworkError when attempting to fetch resource.", Safari "Load failed".
 */
const NETWORK_MESSAGE = /failed to fetch|networkerror|load failed|network request failed/i;

/** True when `error` means the request never completed, rather than that it failed. */
function isNetworkError(error: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true;
  return error instanceof TypeError && NETWORK_MESSAGE.test(error.message);
}

/**
 * Any caught value as a `Failure`: an `ActionError`'s own, `SYS-E-0001` when
 * the request never completed, otherwise `SYS-S-0001`.
 */
export function toFailure(error: unknown): Failure {
  if (error instanceof ActionError) return error.failure;

  const def = isNetworkError(error) ? SYSTEM_ERRORS.UNREACHABLE : SYSTEM_ERRORS.UNEXPECTED;
  return { success: false, code: def.code, error: def.message };
}

/**
 * What to tell the user about `failure`: its message, else its first field
 * error, else a generic one.
 */
export function failureMessage(failure: Failure): string {
  return (
    failure.error || Object.values(failure.errors ?? {})[0] || SYSTEM_ERRORS.UNEXPECTED.message
  );
}
