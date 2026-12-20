import type { RoleGrant } from '@lib/auth/access-policy';
import { isBuiltInRole, isLockedRole } from '@lib/constants/roles';
import type { PermissionInfo } from '@modules/permission/permission.model';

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
  /** The permissions the role grants, by key. Described, so pages can show what each one allows. */
  permissions: PermissionInfo[];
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

/** A `roles` row as `RoleRepository` selects it for a `RoleSummary`. */
export interface RoleSummaryRow {
  id: string;
  name: string;
  description: string | null;
  permissions: { permission: PermissionInfo }[];
  _count: { users: number };
}

/** The roles tab's list, with the size of the permission catalog for "N of M" counts. */
export interface RoleList {
  roles: RoleSummary[];
  /** Permissions that exist, all roles together. */
  permissionCount: number;
}

/** A role as `RoleRepository` selects it for a `RoleOption`. */
export type RoleOptionRow = Omit<RoleSummaryRow, '_count'>;

export function toRoleOption(row: RoleOptionRow): RoleOption {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    permissions: row.permissions
      .map((grant) => grant.permission)
      .sort((a, b) => a.key.localeCompare(b.key)),
    builtIn: isBuiltInRole(row.name),
  };
}

export function toRoleSummary(row: RoleSummaryRow): RoleSummary {
  return {
    ...toRoleOption(row),
    userCount: row._count.users,
    locked: isLockedRole(row.name),
  };
}

export function toRoleGrant(row: UserRoleRow): RoleGrant {
  return {
    name: row.role.name,
    permissions: row.role.permissions.map((grant) => grant.permission.key),
  };
}
