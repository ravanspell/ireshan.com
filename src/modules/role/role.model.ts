import type { RoleGrant } from '@lib/auth/access-policy';
import { isBuiltInRole, isLockedRole } from '@lib/constants/roles';
import type { Page } from '@lib/pagination';
import type { PermissionInfo } from '@modules/permission/permission.model';

export type { RoleGrant };

/** A `user_roles` row as `RoleRepository` selects it. */
export interface UserRoleRow {
  role: {
    name: string;
    permissions: { permission: { key: string } }[];
  };
}

/**
 * A role as pickers and user rows show it: enough to name it and to tell what
 * it grants.
 */
export interface RoleOption {
  id: string;
  /** e.g. `admin`. Unique, lowercase. */
  name: string;
  description: string | null;
  /** The permissions the role grants. Described, so pages can show what each one allows. */
  permissions: PermissionInfo[];
  /**
   * Created by `prisma/reference/20_roles.sql`. Can't be renamed or deleted:
   * the next deploy would create it again.
   */
  builtIn: boolean;
}

/**
 * A row of the Roles tab: counts instead of the permissions themselves, so a
 * page of roles stays small however much each one grants.
 */
export interface RoleSummary extends Omit<RoleOption, 'permissions'> {
  /** How many permissions the role grants. */
  permissionCount: number;
  /** How many users hold the role. */
  userCount: number;
  /**
   * The reference data owns its permissions as well (`admin` holds every
   * permission on each deploy), so the whole role is read-only.
   */
  locked: boolean;
}

/** One role with everything it grants, for the role editor. */
export interface RoleDetail extends RoleSummary {
  permissions: PermissionInfo[];
}

/** The Roles tab's list, with the size of the permission catalog for "N of M" counts. */
export interface RoleList {
  roles: Page<RoleSummary>;
  /** Permissions that exist, all roles together. */
  permissionCount: number;
}

/** A `roles` row as `RoleRepository` selects it for a `RoleSummary`. */
export interface RoleSummaryRow {
  id: string;
  name: string;
  description: string | null;
  _count: { users: number; permissions: number };
}

/** A role as `RoleRepository` selects it for a `RoleOption`. */
export interface RoleOptionRow {
  id: string;
  name: string;
  description: string | null;
  permissions: { permission: PermissionInfo }[];
}

/** A role as `RoleRepository` selects it for a `RoleDetail`. */
export type RoleDetailRow = RoleSummaryRow & RoleOptionRow;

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
    id: row.id,
    name: row.name,
    description: row.description,
    builtIn: isBuiltInRole(row.name),
    permissionCount: row._count.permissions,
    userCount: row._count.users,
    locked: isLockedRole(row.name),
  };
}

export function toRoleDetail(row: RoleDetailRow): RoleDetail {
  return { ...toRoleSummary(row), permissions: toRoleOption(row).permissions };
}

export function toRoleGrant(row: UserRoleRow): RoleGrant {
  return {
    name: row.role.name,
    permissions: row.role.permissions.map((grant) => grant.permission.key),
  };
}
