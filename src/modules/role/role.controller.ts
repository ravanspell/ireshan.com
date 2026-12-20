import { BaseController } from '@lib/core/base.controller';
import { Authenticated } from '@lib/auth/authenticated.decorator';
import { assertCanGrant } from '@lib/auth/permission-utils';
import { PERMISSIONS } from '@lib/constants/permissions';
import { ROUTES } from '@lib/constants/routes';
import { RoleService } from './role.service';
import { createRoleSchema, roleIdSchema } from './role.dto';

/** Server Action handlers for roles. */
export class RoleController extends BaseController {
  constructor(private roleService: RoleService) {
    super();
  }

  // ---------- Reads ----------

  /** Every role, for the Settings › Roles tab. */
  @Authenticated({ permissions: [PERMISSIONS.ROLE_READ] })
  public listRoles() {
    return this.run('Failed to load roles', () => this.roleService.listRoles());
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
