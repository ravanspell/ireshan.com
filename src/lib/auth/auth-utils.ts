import { AsyncLocalStorage } from 'node:async_hooks';
import type { User } from '@supabase/supabase-js';
import { UnauthorizedError } from '@lib/errors';

/**
 * Session helpers.
 *
 * The session check behind `@Authenticated()`, and the signed-in user of a decorated call.
 */

/** Returns the signed-in user on this request, or `null`. */
export type SessionCheck = () => Promise<User | null>;

let sessionCheck: SessionCheck | undefined;

/** The user of the current `@Authenticated()` call. */
const userContext = new AsyncLocalStorage<User>();

/**
 * Installs the function `@Authenticated()` uses to find the signed-in user.
 * Called once by `@lib/composition`.
 *
 * @param check - Returns the signed-in user, or `null` (`AuthService.getCurrentUser`)
 */
export function installSessionCheck(check: SessionCheck): void {
  sessionCheck = check;
}

/**
 * Gets the signed-in user for a decorated call. A nested call reuses the outer call's user.
 *
 * @internal Used by `@Authenticated()`.
 * @param key - Name of the decorated method, for error messages
 * @returns The signed-in user
 * @throws UnauthorizedError when nobody is signed in
 * @throws Error when no session check is installed
 */
export async function resolveUser(key: string | symbol): Promise<User> {
  if (!sessionCheck) {
    throw new Error(
      `[auth] ${String(key)} ran before the session check was installed - ` +
        `reach services through the controllers exported by "@lib/composition".`,
    );
  }

  const user = userContext.getStore() ?? (await sessionCheck());
  if (!user) throw new UnauthorizedError();

  return user;
}

/**
 * Runs a function as the given user, so {@link currentUser} returns them inside it.
 *
 * @internal Used by `@Authenticated()`.
 * @param user - The signed-in user
 * @param fn - The function to run
 * @returns What `fn` returns
 */
export function runAsUser<R>(user: User, fn: () => R): R {
  return userContext.run(user, fn);
}

/**
 * Gets the signed-in user inside an `@Authenticated()` method, or a service it calls.
 *
 * @returns The signed-in user
 * @throws Error when called outside an `@Authenticated()` method
 */
export function currentUser(): User {
  const user = userContext.getStore();
  if (!user) {
    throw new Error('[auth] currentUser() called outside an @Authenticated() method');
  }
  return user;
}
