import type { RoleGrant } from '@lib/auth/access-policy';

export type { RoleGrant };

/** A `user_roles` row as `RoleRepository` selects it. */
export interface UserRoleRow {
  role: {
    name: string;
    permissions: { permission: { key: string } }[];
  };
}

/** A role as the settings pages list it. */
export interface RoleSummary {
  id: string;
  /** e.g. `admin`. Unique, lowercase. */
  name: string;
  description: string | null;
  /** Keys of the permissions the role grants. */
  permissions: string[];
  /** How many users hold the role. */
  userCount: number;
  /**
   * Created by `prisma/reference/20_roles.sql`. Can't be renamed or deleted:
   * the next deploy would create it again.
   */
  builtIn: boolean;
  /**
   * The reference data owns its permissions as well (`admin` holds every
   * permission on each deploy), so the whole role is read-only.
   */
  locked: boolean;
}

/**
 * A role as pickers and user rows show it: enough to name it and to tell what
 * it grants, without the counts a full `RoleSummary` needs.
 */
export type RoleOption = Pick<
  RoleSummary,
  'id' | 'name' | 'description' | 'permissions' | 'builtIn'
>;

export function toRoleGrant(row: UserRoleRow): RoleGrant {
  return {
    name: row.role.name,
    permissions: row.role.permissions.map((grant) => grant.permission.key),
  };
}
