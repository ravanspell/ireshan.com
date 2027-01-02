import type { User } from '@supabase/supabase-js';
import { BaseController, type ControllerResult } from '@lib/core/base.controller';
import { ForbiddenError } from '@lib/errors';
import {
  hasRequirements,
  isAllowed,
  type AccessRequirement,
  type UserAccess,
} from './access-policy';
import { resolveUser, runAsUser } from './auth-utils';
import { resolveAccess, runWithAccess } from './permission-utils';

/**
 * Gates a controller method: the caller must be signed in and, when a
 * requirement is given, hold the roles or permissions it lists. For
 * controller methods only; services stay free of access checks.
 *
 * The check never throws to the caller. Its outcome comes back as a failure
 * result, built by `BaseController.toFailureResult` like the method's own `run()`:
 * - no session: `UNAUTHORIZED` (401);
 * - signed in without the access: `FORBIDDEN` (403);
 * - the check itself broke (the database is down, or `@lib/composition`
 *   never installed the session check): `SYS-S-0001`, logged under a `ref`.
 *
 * Next.js signals (`redirect()`…) are still rethrown. Once the check passes,
 * the method runs with `currentUser()`, and with `currentAccess()` when a
 * requirement was checked. What the method throws is up to the method:
 * wrap its body in `run()`.
 *
 * @param requirement - Roles and/or permissions to require; omit for any signed-in user
 * @returns The method decorator
 * @throws Error at class definition when `requirement` lists no role or permission,
 * or when it decorates something other than a method
 *
 * @example
 * ```ts
 * @Authenticated()
 * public getProfile() { ... }
 *
 * @Authenticated({ permissions: [PERMISSIONS.POST_DELETE] })
 * public deletePost(id: string) { ... }
 *
 * // Admins, or anyone granted post:publish.
 * @Authenticated({ roles: ['admin'], permissions: [PERMISSIONS.POST_PUBLISH], match: 'any' })
 * public publishPost(id: string) { ... }
 * ```
 */
export function Authenticated(requirement?: AccessRequirement) {
  // An empty requirement would refuse everyone (`isAllowed` is false when
  // nothing is listed), so it is rejected here, where the mistake is made.
  if (requirement && !hasRequirements(requirement)) {
    throw new Error(
      '[auth] @Authenticated() was given no roles or permissions. ' +
        'Pass no options to require only a signed-in user.',
    );
  }

  // Copied and frozen, so the caller can't change the check after decorating.
  const required: Readonly<AccessRequirement> | undefined =
    requirement &&
    Object.freeze({
      roles: Object.freeze([...(requirement.roles ?? [])]),
      permissions: Object.freeze([...(requirement.permissions ?? [])]),
      match: requirement.match ?? 'all',
    });

  return <A extends unknown[], R>(
    target: object,
    key: string | symbol,
    descriptor: TypedPropertyDescriptor<(...args: A) => Promise<ControllerResult<R>>>,
  ): void => {
    const method = descriptor.value;
    if (!method) {
      throw new Error(`[auth] @Authenticated() on ${String(key)} must decorate a method`);
    }

    const source = methodName(target, key);

    descriptor.value = async function (this: unknown, ...args: A): Promise<ControllerResult<R>> {
      let user: User;
      let access: UserAccess | undefined;
      try {
        ({ user, access } = await authorize(key, required));
      } catch (error) {
        return BaseController.toFailureResult(error, { source });
      }

      const call = () => method.apply(this, args);
      return runAsUser(user, () => (access ? runWithAccess(user.id, access, call) : call()));
    };
  };
}

/**
 * Finds the signed-in user and, when there is a requirement, loads their
 * access and checks it. A nested decorated call reuses the outer call's user
 * and access rather than loading them again.
 *
 * @throws UnauthorizedError when nobody is signed in
 * @throws ForbiddenError when the user's access doesn't meet `required`
 * @throws Error when the check can't run (see `resolveUser`, `resolveAccess`)
 */
async function authorize(
  key: string | symbol,
  required: AccessRequirement | undefined,
): Promise<{ user: User; access?: UserAccess }> {
  const user = await resolveUser(key);
  if (!required) return { user };

  const access = await resolveAccess(key, user.id);
  if (!isAllowed(access, required)) throw new ForbiddenError();
  return { user, access };
}

/**
 * The decorated method's name for log lines, e.g. `PostController.deleteDraft`.
 * A decorator on a static method gets the class itself as `target`, and on an
 * instance method it gets the prototype.
 */
function methodName(target: object, key: string | symbol): string {
  const className = typeof target === 'function' ? target.name : target.constructor.name;
  return `${className}.${String(key)}`;
}
