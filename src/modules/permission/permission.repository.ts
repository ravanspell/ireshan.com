import { BaseRepository } from '@lib/core/base.repository';

/** `permissions` and `user_permissions` (direct grants). */
export class PermissionRepository extends BaseRepository {
  /** Permission keys granted to the user directly. */
  public async findKeysByUserId(userId: string): Promise<string[]> {
    const rows = await this.tx.userPermission.findMany({
      where: { userId },
      select: { permission: { select: { key: true } } },
    });

    return rows.map((row) => row.permission.key);
  }

  /** How many permissions exist. */
  public async count(): Promise<number> {
    return this.tx.permission.count();
  }

  /** Ids of the permissions with the given keys. Keys with no permission are left out. */
  public async findIdsByKeys(keys: readonly string[]): Promise<{ id: string; key: string }[]> {
    if (keys.length === 0) return [];

    return this.tx.permission.findMany({
      where: { key: { in: [...keys] } },
      select: { id: true, key: true },
    });
  }
}
