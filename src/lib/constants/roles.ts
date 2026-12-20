/**
 * Roles created by `prisma/reference/20_roles.sql`. Keep in step with that file.
 *
 * Built-in roles can't be renamed or deleted: the next deploy would create them again.
 */
export const BUILT_IN_ROLES = {
  /** Holds every permission. */
  ADMIN: 'admin',
  /** The default role for writers. */
  EDITOR: 'editor',
} as const;

export type BuiltInRole = (typeof BUILT_IN_ROLES)[keyof typeof BUILT_IN_ROLES];

/**
 * Built-in roles whose permissions the reference data enforces too (`admin`
 * gets every permission on each deploy), so the whole role is read-only.
 */
export const LOCKED_ROLES: readonly BuiltInRole[] = [BUILT_IN_ROLES.ADMIN];

export function isBuiltInRole(name: string): boolean {
  return (Object.values(BUILT_IN_ROLES) as string[]).includes(name);
}

export function isLockedRole(name: string): boolean {
  return (LOCKED_ROLES as readonly string[]).includes(name);
}
