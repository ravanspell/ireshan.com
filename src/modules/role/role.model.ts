import type { RoleGrant } from '@lib/auth/access-policy';

export type { RoleGrant };

/** A `user_roles` row as `RoleRepository` selects it. */
export interface UserRoleRow {
  role: {
    name: string;
    permissions: { permission: { key: string } }[];
  };
}

export function toRoleGrant(row: UserRoleRow): RoleGrant {
  return {
    name: row.role.name,
    permissions: row.role.permissions.map((grant) => grant.permission.key),
  };
}
