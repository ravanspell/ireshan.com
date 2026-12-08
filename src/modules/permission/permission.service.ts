import { BaseService } from '@lib/core/base.service';
import { PermissionRepository } from './permission.repository';

export class PermissionService extends BaseService {
  constructor(private permissionRepository: PermissionRepository) {
    super();
  }

  /** Keys of the permissions granted to `userId` directly, on top of their roles'. */
  public async getUserPermissions(userId: string): Promise<string[]> {
    return this.permissionRepository.findKeysByUserId(userId);
  }
}
