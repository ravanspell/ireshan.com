import { BaseRepository } from '@lib/core/base.repository';
import { toRoleGrant, type RoleGrant, type RoleSummary } from './role.model';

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
      select: {
        id: true,
        name: true,
        description: true,
        permissions: { select: { permission: { select: { key: true } } } },
      },
    });

    return {
      id: role.id,
      name: role.name,
      description: role.description,
      permissions: role.permissions.map((grant) => grant.permission.key).sort(),
      userCount: 0,
      builtIn: false,
      locked: false,
    };
  }
}
