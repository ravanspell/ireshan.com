import { BaseService } from '@lib/core/base.service';
import { RoleRepository } from './role.repository';
import type { RoleGrant } from './role.model';

/** Roles, the permissions they grant, and the roles users hold. */
export class RoleService extends BaseService {
  constructor(private roleRepository: RoleRepository) {
    super();
  }

  /** The user's roles with their permission keys. */
  public async getUserRoles(userId: string): Promise<RoleGrant[]> {
    return this.roleRepository.findByUserId(userId);
  }
}
