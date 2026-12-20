import { BaseService, IsolationLevel, Transactional } from '@lib/core/base.service';
import { isBuiltInRole } from '@lib/constants/roles';
import type { PermissionService } from '@modules/permission/permission.service';
import { RoleRepository } from './role.repository';
import { ROLES_PAGE_SIZE, type CreateRoleData, type ListRolesQuery } from './role.dto';
import type { RoleDetail, RoleGrant, RoleList, RoleOption, RoleSummary } from './role.model';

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

  /** Each user's roles, by user id. Users without any are left out. */
  public async getRolesByUser(userIds: readonly string[]): Promise<Map<string, RoleOption[]>> {
    const rows = await this.roleRepository.findOptionsByUserIds(userIds);
    const byUser = new Map<string, RoleOption[]>();
    for (const { userId, role } of rows) {
      byUser.set(userId, [...(byUser.get(userId) ?? []), role]);
    }
    return byUser;
  }

  /** A page of roles matching the search, with counts, and the size of the permission catalog. */
  public async listRoles({ q, page }: ListRolesQuery): Promise<RoleList> {
    const [{ roles, total }, permissionCount] = await Promise.all([
      this.roleRepository.findSummaries(q, (page - 1) * ROLES_PAGE_SIZE, ROLES_PAGE_SIZE),
      this.permissionService.countPermissions(),
    ]);
    return { roles: { items: roles, total, page, pageSize: ROLES_PAGE_SIZE }, permissionCount };
  }

  /**
   * One role with every permission it grants, for the role editor.
   *
   * @throws NotFoundError when no role has the id
   */
  public async getRole(id: string): Promise<RoleDetail> {
    const role = await this.roleRepository.findDetailById(id);
    if (role === null) this.notFound('Role');
    return role;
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

  /**
   * Deletes a custom role. Users who held it lose what it gave them, unless
   * another role or a direct grant gives the same.
   *
   * @throws NotFoundError when no role has the id
   * @throws BadRequestError for a built-in role: the next deploy would create it again
   */
  @Transactional()
  public async deleteRole(id: string): Promise<void> {
    const name = await this.roleRepository.findNameById(id);
    if (name === null) this.notFound('Role');
    if (isBuiltInRole(name)) {
      this.badRequest(`"${name}" is a built-in role and can't be deleted`);
    }

    if (!(await this.roleRepository.delete(id))) this.notFound('Role');
  }
}
