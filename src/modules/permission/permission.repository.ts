import { Db } from '@lib/db';
import { BaseRepository } from '@lib/core/base.repository';

/** `permissions` and `user_permissions` (direct grants). */
export class PermissionRepository extends BaseRepository {
  constructor(db: Db) {
    super(db);
  }

  /** Permission keys granted to the user directly. */
  public async findKeysByUserId(userId: string): Promise<string[]> {
    const rows = await this.tx.userPermission.findMany({
      where: { userId },
      select: { permission: { select: { key: true } } },
    });

    return rows.map((row) => row.permission.key);
  }
}
