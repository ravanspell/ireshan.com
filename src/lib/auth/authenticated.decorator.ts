import type { User } from '@supabase/supabase-js';
import { BaseController, type ControllerResult } from '@lib/core/base.controller';
import { DomainError, ForbiddenError } from '@lib/errors';
import {
  hasRequirements,
  isAllowed,
  type AccessRequirement,
  type UserAccess,
} from './access-policy';
import { resolveUser, runAsUser } from './auth-utils';
import { resolveAccess, runWithAccess } from './permission-utils';

/**
 * Authenticated decorator.
 *
 * Gates controller methods by sign-in, roles and permissions.
 */

/**
 * Gates a controller method. The caller must be signed in and, when a requirement
 * is given, hold the required roles or permissions.
 *
 * A refusal returns a failure result instead of throwing: `UNAUTHORIZED` (401)
 * with no session, `FORBIDDEN` (403) without access. Controller methods only;
 * services stay free of access checks.
 *
 * @param requirement - Roles and/or permissions to require; omit for any signed-in user
 * @returns The method decorator
 * @throws Error at class definition when `requirement` lists no role or permission
 * @throws Error at call time when the session check or access resolver isn't installed,
 * or when either fails unexpectedly (e.g. the database is down)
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
  if (requirement && !hasRequirements(requirement)) {
    throw new Error(
      '[auth] @Authenticated() was given no roles or permissions. ' +
        'Pass no options to require only a signed-in user.',
    );
  }

  // Copied, so the caller can't change the check later.
  const required: AccessRequirement | undefined = requirement && {
    roles: [...(requirement.roles ?? [])],
    permissions: [...(requirement.permissions ?? [])],
    match: requirement.match ?? 'all',
  };

  return <A extends unknown[], R>(
    _target: object,
    key: string | symbol,
    descriptor: TypedPropertyDescriptor<(...args: A) => Promise<ControllerResult<R>>>,
  ): void => {
    const method = descriptor.value;
    if (!method) {
      throw new Error(`[auth] @Authenticated() on ${String(key)} must decorate a method`);
    }

    descriptor.value = async function (this: unknown, ...args: A): Promise<ControllerResult<R>> {
      // Check sign-in and access; refusals become failure results.
      let user: User;
      let access: UserAccess | undefined;
      try {
        user = await resolveUser(key);
        if (required) {
          access = await resolveAccess(key, user.id);
          if (!isAllowed(access, required)) throw new ForbiddenError();
        }
      } catch (error) {
        if (error instanceof DomainError) return BaseController.toFailureResult(error);
        throw error;
      }

      // Run the method with the user (and access, if checked) available to the helpers.
      const call = () => method.apply(this, args);
      return runAsUser(user, () => (access ? runWithAccess(user.id, access, call) : call()));
    };
  };
}
