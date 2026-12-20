import { BaseRepository } from '@lib/core/base.repository';
import { toRoleGrant, toRoleSummary, type RoleGrant, type RoleSummary } from './role.model';

/** What a `RoleSummary` needs from `roles`, in one query. */
const SUMMARY_SELECT = {
  id: true,
  name: true,
  description: true,
  permissions: { select: { permission: { select: { key: true, description: true } } } },
  _count: { select: { users: true } },
} as const;

/** `roles`, `role_permissions` and `user_roles`. */
export class RoleRepository extends BaseRepository {
  /** The user's roles with their permission keys, in one query. */
  public async findByUserId(userId: string): Promise<RoleGrant[]> {
    const rows = await this.tx.userRole.findMany({
      where: { userId },
      select: {
        role: {
          select: {
            name: true,
            permissions: {
              select: {
                permission: {
                  select: {
                    key: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    return rows.map(toRoleGrant);
  }

  public async nameExists(name: string): Promise<boolean> {
    const role = await this.tx.role.findUnique({ where: { name }, select: { id: true } });
    return role !== null;
  }

  /** Every role, built-in ones first, then by name. */
  public async findAllSummaries(): Promise<RoleSummary[]> {
    const rows = await this.tx.role.findMany({ select: SUMMARY_SELECT, orderBy: { name: 'asc' } });
    const roles = rows.map(toRoleSummary);
    return [...roles.filter((role) => role.builtIn), ...roles.filter((role) => !role.builtIn)];
  }

  /** Creates a role granting the given permissions. A new role is custom and held by no one. */
  public async create(data: {
    name: string;
    description: string | null;
    permissionIds: readonly string[];
  }): Promise<RoleSummary> {
    const role = await this.tx.role.create({
      data: {
        name: data.name,
        description: data.description,
        permissions: {
          create: data.permissionIds.map((permissionId) => ({ permissionId })),
        },
      },
      select: SUMMARY_SELECT,
    });

    return toRoleSummary(role);
  }
}
