import { BaseService } from '@lib/core/base.service';
import { SEARCH_RESULT_LIMIT } from '@lib/search';
import { PermissionRepository } from './permission.repository';
import type { PermissionInfo } from './permission.model';

export class PermissionService extends BaseService {
  constructor(private permissionRepository: PermissionRepository) {
    super();
  }

  /** Keys of the permissions granted to `userId` directly, on top of their roles'. */
  public async getUserPermissions(userId: string): Promise<string[]> {
    return this.permissionRepository.findKeysByUserId(userId);
  }

  /** Each user's direct grants, by user id. Users without any are left out. */
  public async getDirectPermissionsByUser(
    userIds: readonly string[],
  ): Promise<Map<string, PermissionInfo[]>> {
    const rows = await this.permissionRepository.findDirectByUserIds(userIds);
    const byUser = new Map<string, PermissionInfo[]>();
    for (const { userId, permission } of rows) {
      byUser.set(userId, [...(byUser.get(userId) ?? []), permission]);
    }
    return byUser;
  }

  public async searchPermissions(query: string): Promise<PermissionInfo[]> {
    if (!query) return [];
    return this.permissionRepository.search(query, SEARCH_RESULT_LIMIT);
  }

  /** How many permissions exist. */
  public async countPermissions(): Promise<number> {
    return this.permissionRepository.count();
  }

  /**
   * Ids of the permissions with the given keys, for granting them.
   *
   * @throws BadRequestError naming the keys that match no permission
   */
  public async resolveIds(keys: readonly string[]): Promise<string[]> {
    const found = await this.permissionRepository.findIdsByKeys(keys);
    const known = new Set(found.map((permission) => permission.key));
    const unknown = keys.filter((key) => !known.has(key));
    if (unknown.length > 0) {
      this.badRequest(`Unknown permission: ${unknown.join(', ')}`);
    }

    return found.map((permission) => permission.id);
  }
}
