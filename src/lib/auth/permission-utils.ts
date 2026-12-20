import { AsyncLocalStorage } from 'node:async_hooks';
import type { Permission } from '@lib/constants/permissions';
import { ForbiddenError } from '@lib/errors';
import { isAllowed, type UserAccess } from './access-policy';

/**
 * Permission helpers.
 *
 * The access resolver behind `@Authenticated({ roles, permissions })`, and checks for use
 * inside a decorated method.
 */

/** Loads a user's roles and effective permissions. */
export type AccessResolver = (userId: string) => Promise<UserAccess>;

let accessResolver: AccessResolver | undefined;

/** The access of the current `@Authenticated({ roles, permissions })` call. */
const accessContext = new AsyncLocalStorage<{ userId: string; access: UserAccess }>();

/**
 * Installs the function `@Authenticated()` uses to load a user's access.
 * Called once by `@lib/composition`.
 *
 * @param resolver - Loads a user's roles and effective permissions
 */
export function installAccessResolver(resolver: AccessResolver): void {
  accessResolver = resolver;
}

/**
 * Gets a user's access for a decorated call. A nested call reuses the outer call's access.
 *
 * @internal Used by `@Authenticated()`.
 * @param key - Name of the decorated method, for error messages
 * @param userId - The signed-in user's id
 * @returns The user's roles and effective permissions
 * @throws Error when no access resolver is installed
 */
export async function resolveAccess(key: string | symbol, userId: string): Promise<UserAccess> {
  const outer = accessContext.getStore();
  if (outer?.userId === userId) return outer.access;

  if (!accessResolver) {
    throw new Error(
      `[auth] ${String(key)} ran before the access resolver was installed - ` +
        `reach services through the controllers exported by "@lib/composition".`,
    );
  }
  return accessResolver(userId);
}

/**
 * Runs a function with the given access, so {@link currentAccess} returns it inside.
 *
 * @internal Used by `@Authenticated()`.
 * @param userId - The signed-in user's id
 * @param access - The user's roles and effective permissions
 * @param fn - The function to run
 * @returns What `fn` returns
 */
export function runWithAccess<R>(userId: string, access: UserAccess, fn: () => R): R {
  return accessContext.run({ userId, access }, fn);
}

/**
 * Gets the signed-in user's access inside an `@Authenticated({ roles, permissions })` method.
 *
 * @returns The user's roles and effective permissions
 * @throws Error when called outside such a method, including a plain `@Authenticated()` one
 */
export function currentAccess(): UserAccess {
  const scope = accessContext.getStore();
  if (!scope) {
    throw new Error(
      '[auth] currentAccess() called outside an @Authenticated({ roles, permissions }) method',
    );
  }
  return scope.access;
}

/**
 * Checks whether the current user holds all of the given permissions.
 *
 * @param permissions - Permission keys to check
 * @returns `true` when the user holds all of them; `false` when none are given
 * @throws Error when called outside an `@Authenticated({ roles, permissions })` method
 */
export function hasPermissions(...permissions: Permission[]): boolean {
  return isAllowed(currentAccess(), { permissions });
}

/**
 * Checks whether the current user holds any of the given roles.
 *
 * @param roles - Role names to check
 * @returns `true` when the user holds one of them; `false` when none are given
 * @throws Error when called outside an `@Authenticated({ roles, permissions })` method
 */
export function hasAnyRole(...roles: string[]): boolean {
  return isAllowed(currentAccess(), { roles });
}

/**
 * Requires the current user to hold all of the given permissions. For checks that depend on
 * the input, which the decorator can't see. Call it in a controller, inside `run()`, where
 * the error becomes a `FORBIDDEN` result.
 *
 * @param permissions - Permission keys to require
 * @throws ForbiddenError when the user lacks any of them
 * @throws Error when called outside an `@Authenticated({ roles, permissions })` method
 *
 * @example
 * ```ts
 * if (published !== current) assertPermissions(PERMISSIONS.POST_PUBLISH);
 * ```
 */
export function assertPermissions(...permissions: Permission[]): void {
  if (!hasPermissions(...permissions)) {
    throw new ForbiddenError();
  }
}

/**
 * Requires the current user to hold every permission they are about to grant, so a role or
 * a user can't be given more than the person granting it has. For endpoints that hand out
 * permissions, whose keys come from the input rather than from `PERMISSIONS`.
 *
 * @param permissionKeys - Keys of the permissions being granted
 * @throws ForbiddenError naming the keys the user doesn't hold
 * @throws Error when called outside an `@Authenticated({ roles, permissions })` method
 *
 * @example
 * ```ts
 * assertCanGrant(data.permissionKeys);
 * ```
 */
export function assertCanGrant(permissionKeys: readonly string[]): void {
  const held = currentAccess().permissions;
  const notHeld = permissionKeys.filter((key) => !held.has(key));
  if (notHeld.length > 0) {
    throw new ForbiddenError(`You can only grant permissions you hold: ${notHeld.join(', ')}`);
  }
}
