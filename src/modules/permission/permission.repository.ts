import { BaseRepository } from '@lib/core/base.repository';
import type { PermissionInfo } from './permission.model';

const INFO_SELECT = { key: true, description: true } as const;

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

  /** Permissions granted directly to any of the users, with who holds each. */
  public async findDirectByUserIds(
    userIds: readonly string[],
  ): Promise<{ userId: string; permission: PermissionInfo }[]> {
    if (userIds.length === 0) return [];

    return this.tx.userPermission.findMany({
      where: { userId: { in: [...userIds] } },
      select: { userId: true, permission: { select: INFO_SELECT } },
      orderBy: { permission: { key: 'asc' } },
    });
  }

  /**
   * Up to `limit` permissions matching `query`, case ignored. Keys that start
   * with it come first, then keys or descriptions that contain it.
   */
  public async search(query: string, limit: number): Promise<PermissionInfo[]> {
    const text = this.escapeLike(query);
    const byPrefix = await this.tx.permission.findMany({
      where: { key: { startsWith: text, mode: 'insensitive' } },
      select: INFO_SELECT,
      orderBy: { key: 'asc' },
      take: limit,
    });
    if (byPrefix.length === limit) return byPrefix;

    const byContent = await this.tx.permission.findMany({
      where: {
        key: { notIn: byPrefix.map((permission) => permission.key) },
        OR: [
          { key: { contains: text, mode: 'insensitive' } },
          { description: { contains: text, mode: 'insensitive' } },
        ],
      },
      select: INFO_SELECT,
      orderBy: { key: 'asc' },
      take: limit - byPrefix.length,
    });
    return [...byPrefix, ...byContent];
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
