import type { Permission } from '@lib/constants/permissions';

/**
 * Access policy.
 *
 * The rules behind `@Authenticated({ roles, permissions })`, as pure functions.
 */

/** A user's roles and effective permissions. */
export interface UserAccess {
  /** Names of the roles the user holds. */
  roles: ReadonlySet<string>;
  /** Permission keys from the user's roles plus their direct grants. */
  permissions: ReadonlySet<string>;
}

/** A role and the permission keys it grants. */
export interface RoleGrant {
  /** Role name, e.g. `admin`. */
  name: string;
  /** Permission keys the role grants. */
  permissions: readonly string[];
}

/** What an endpoint requires. */
export interface AccessRequirement {
  /** The user must hold any of these roles. */
  roles?: readonly string[];
  /** The user must hold all of these permissions. */
  permissions?: readonly Permission[];
  /** With both listed: `'all'` (default) needs both checks to pass, `'any'` either. */
  match?: 'all' | 'any';
}

/**
 * Merges a user's roles and direct grants into their access.
 *
 * @param roleGrants - The roles the user holds, with their permission keys
 * @param directPermissions - Permission keys granted to the user directly
 * @returns The user's role names, and the union of all their permission keys
 */
export function toUserAccess(
  roleGrants: readonly RoleGrant[],
  directPermissions: readonly string[],
): UserAccess {
  return {
    roles: new Set(roleGrants.map((grant) => grant.name)),
    permissions: new Set([
      ...roleGrants.flatMap((grant) => grant.permissions),
      ...directPermissions,
    ]),
  };
}

/**
 * Checks that a requirement lists something to check.
 *
 * @param requirement - The requirement to inspect
 * @returns `true` when at least one role or permission is listed
 */
export function hasRequirements({ roles = [], permissions = [] }: AccessRequirement): boolean {
  return roles.length > 0 || permissions.length > 0;
}

/**
 * Checks whether a user's access meets a requirement.
 *
 * @param access - What the user holds
 * @param requirement - What the endpoint requires
 * @returns `true` when allowed; `false` when not, or when nothing is listed
 *
 * @example
 * ```ts
 * isAllowed(access, { permissions: ['post:read', 'post:write'] }); // holds both
 * isAllowed(access, { roles: ['admin'], permissions: ['post:publish'], match: 'any' }); // either
 * ```
 */
export function isAllowed(access: UserAccess, requirement: AccessRequirement): boolean {
  const { roles = [], permissions = [], match = 'all' } = requirement;

  const checks: boolean[] = [];
  if (roles.length > 0) checks.push(roles.some((role) => access.roles.has(role)));
  if (permissions.length > 0) {
    checks.push(permissions.every((permission) => access.permissions.has(permission)));
  }

  if (checks.length === 0) return false;
  return match === 'any' ? checks.some(Boolean) : checks.every(Boolean);
}
