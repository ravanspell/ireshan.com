import { BaseController } from '@lib/core/base.controller';
import { Authenticated } from '@lib/auth/authenticated.decorator';
import { assertCanGrant } from '@lib/auth/permission-utils';
import { PERMISSIONS } from '@lib/constants/permissions';
import { ROUTES } from '@lib/constants/routes';
import { RoleService } from './role.service';
import { createRoleSchema, listRolesSchema, roleIdSchema } from './role.dto';

/** Server Action handlers for roles. */
export class RoleController extends BaseController {
  constructor(private roleService: RoleService) {
    super();
  }

  // ---------- Reads ----------

  /** A page of roles, for Settings › Roles. `query` is `{ q, page }`. */
  @Authenticated({ permissions: [PERMISSIONS.ROLE_READ] })
  public listRoles(query: unknown) {
    return this.runValidated(listRolesSchema, query, 'Failed to load roles', (data) =>
      this.roleService.listRoles(data),
    );
  }

  /** One role with its permissions, for the role editor. */
  @Authenticated({ permissions: [PERMISSIONS.ROLE_READ] })
  public getRole(id: unknown) {
    return this.runValidated(roleIdSchema, id, 'Failed to load role', (roleId) =>
      this.roleService.getRole(roleId),
    );
  }

  // ---------- Writes ----------

  /**
   * Creates a custom role. The caller may only grant permissions they hold
   * themselves, so `role:write` can't be used to reach further than that.
   */
  @Authenticated({ permissions: [PERMISSIONS.ROLE_WRITE] })
  public createRole(input: unknown) {
    return this.runValidated(createRoleSchema, input, 'Failed to create role', async (data) => {
      assertCanGrant(data.permissionKeys);
      const role = await this.roleService.createRole(data);
      this.revalidate(ROUTES.ADMIN.SETTINGS.ROLES);
      return role;
    });
  }

  /** Deletes a custom role. Built-in roles are refused. */
  @Authenticated({ permissions: [PERMISSIONS.ROLE_DELETE] })
  public deleteRole(id: unknown) {
    return this.runValidated(roleIdSchema, id, 'Failed to delete role', async (roleId) => {
      await this.roleService.deleteRole(roleId);
      this.revalidate(ROUTES.ADMIN.SETTINGS.ROLES, ROUTES.ADMIN.SETTINGS.USERS);
    });
  }
}
