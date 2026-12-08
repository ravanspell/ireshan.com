import { Db } from '@lib/db';
import { BaseRepository } from '@lib/core/base.repository';
import { toRoleGrant, type RoleGrant } from './role.model';

/** `roles`, `role_permissions` and `user_roles`. */
export class RoleRepository extends BaseRepository {
  constructor(db: Db) {
    super(db);
  }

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
}
