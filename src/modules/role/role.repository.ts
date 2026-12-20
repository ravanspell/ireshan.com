import { BaseRepository } from '@lib/core/base.repository';
import {
  toRoleGrant,
  toRoleOption,
  toRoleSummary,
  type RoleGrant,
  type RoleOption,
  type RoleSummary,
} from './role.model';

/** What a `RoleOption` needs from `roles`. */
const OPTION_SELECT = {
  id: true,
  name: true,
  description: true,
  permissions: { select: { permission: { select: { key: true, description: true } } } },
} as const;

/** What a `RoleSummary` needs from `roles`, in one query. */
const SUMMARY_SELECT = { ...OPTION_SELECT, _count: { select: { users: true } } } as const;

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

  /** The roles any of the users hold, with who holds each. */
  public async findOptionsByUserIds(
    userIds: readonly string[],
  ): Promise<{ userId: string; role: RoleOption }[]> {
    if (userIds.length === 0) return [];

    const rows = await this.tx.userRole.findMany({
      where: { userId: { in: [...userIds] } },
      select: { userId: true, role: { select: OPTION_SELECT } },
      orderBy: { role: { name: 'asc' } },
    });
    return rows.map(({ userId, role }) => ({ userId, role: toRoleOption(role) }));
  }

  public async nameExists(name: string): Promise<boolean> {
    const role = await this.tx.role.findUnique({ where: { name }, select: { id: true } });
    return role !== null;
  }

  public async findNameById(id: string): Promise<string | null> {
    const role = await this.tx.role.findUnique({ where: { id }, select: { name: true } });
    return role?.name ?? null;
  }

  /**
   * Deletes a role. Its grants and the users holding it go with it
   */
  public async delete(id: string): Promise<boolean> {
    // `deleteMany`, not `delete`: a role deleted meanwhile is a miss, not an exception.
    const { count } = await this.tx.role.deleteMany({ where: { id } });
    return count > 0;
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
