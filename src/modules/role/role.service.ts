import { BaseService, IsolationLevel, Transactional } from '@lib/core/base.service';
import type { PermissionService } from '@modules/permission/permission.service';
import { RoleRepository } from './role.repository';
import type { CreateRoleData } from './role.dto';
import type { RoleGrant, RoleList, RoleSummary } from './role.model';

/** Roles, the permissions they grant, and the roles users hold. */
export class RoleService extends BaseService {
  constructor(
    private roleRepository: RoleRepository,
    private permissionService: PermissionService,
  ) {
    super();
  }

  /** The user's roles with their permission keys. */
  public async getUserRoles(userId: string): Promise<RoleGrant[]> {
    return this.roleRepository.findByUserId(userId);
  }

  /** Every role with its permissions and holders, and the size of the permission catalog. */
  public async listRoles(): Promise<RoleList> {
    const [roles, permissionCount] = await Promise.all([
      this.roleRepository.findAllSummaries(),
      this.permissionService.countPermissions(),
    ]);
    return { roles, permissionCount };
  }

  /**
   * Creates a custom role. Who may grant which permissions is the
   * controller's check; this enforces the data rules.
   *
   * @throws ConflictError when a role already has the name
   * @throws BadRequestError when a permission key doesn't exist
   */
  @Transactional({ isolationLevel: IsolationLevel.Serializable })
  public async createRole(data: CreateRoleData): Promise<RoleSummary> {
    if (await this.roleRepository.nameExists(data.name)) {
      this.conflict(`A role named "${data.name}" already exists`);
    }

    const permissionIds = await this.permissionService.resolveIds([
      ...new Set(data.permissionKeys),
    ]);

    return this.roleRepository.create({
      name: data.name,
      description: data.description || null,
      permissionIds,
    });
  }
}
