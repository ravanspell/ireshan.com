import type { Prisma } from '@generated/prisma/client';
import { BaseRepository } from '@lib/core/base.repository';
import { BUILT_IN_ROLES } from '@lib/constants/roles';
import {
  toRoleDetail,
  toRoleGrant,
  toRoleOption,
  toRoleSummary,
  type RoleDetail,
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

/** What a `RoleSummary` needs from `roles`: counts, not the permissions themselves. */
const SUMMARY_SELECT = {
  id: true,
  name: true,
  description: true,
  _count: { select: { users: true, permissions: true } },
} as const;

/** What a `RoleDetail` needs from `roles`, in one query. */
const DETAIL_SELECT = { ...OPTION_SELECT, _count: SUMMARY_SELECT._count } as const;

const BUILT_IN_NAMES = Object.values(BUILT_IN_ROLES);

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

  /**
   * A page of the roles matching `search`: built-in ones first, then by name.
   * There are only a few built-in roles, so they are read whole and the page
   * is filled up with custom roles from where they start.
   */
  public async findSummaries(
    search: string,
    offset: number,
    limit: number,
  ): Promise<{ roles: RoleSummary[]; total: number }> {
    const where = this.matching(search);
    const builtInWhere = { AND: [where, { name: { in: BUILT_IN_NAMES } }] };
    const customWhere = { AND: [where, { name: { notIn: BUILT_IN_NAMES } }] };

    const [builtIns, customTotal] = await Promise.all([
      this.tx.role.findMany({
        where: builtInWhere,
        select: SUMMARY_SELECT,
        orderBy: { name: 'asc' },
      }),
      this.tx.role.count({ where: customWhere }),
    ]);

    const shownBuiltIns = builtIns.slice(offset, offset + limit);
    const customs =
      shownBuiltIns.length < limit
        ? await this.tx.role.findMany({
            where: customWhere,
            select: SUMMARY_SELECT,
            orderBy: { name: 'asc' },
            skip: Math.max(0, offset - builtIns.length),
            take: limit - shownBuiltIns.length,
          })
        : [];

    return {
      roles: [...shownBuiltIns, ...customs].map(toRoleSummary),
      total: builtIns.length + customTotal,
    };
  }

  /** One role with every permission it grants, or null for an unknown id. */
  public async findDetailById(id: string): Promise<RoleDetail | null> {
    const role = await this.tx.role.findUnique({ where: { id }, select: DETAIL_SELECT });
    return role ? toRoleDetail(role) : null;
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

  /** Roles whose name or description contains `search`, case ignored. Empty matches all. */
  private matching(search: string): Prisma.RoleWhereInput {
    if (!search) return {};
    const text = this.escapeLike(search);
    return {
      OR: [
        { name: { contains: text, mode: 'insensitive' } },
        { description: { contains: text, mode: 'insensitive' } },
      ],
    };
  }
}
