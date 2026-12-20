import { BaseController } from '@lib/core/base.controller';
import { Authenticated } from '@lib/auth/authenticated.decorator';
import { PERMISSIONS } from '@lib/constants/permissions';
import { searchQuerySchema } from '@lib/search';
import { PermissionService } from './permission.service';

/** Server Action handlers for the permission catalog. */
export class PermissionController extends BaseController {
  constructor(private permissionService: PermissionService) {
    super();
  }

  // ---------- Reads ----------

  /**
   * Permissions matching `query`, for the pickers in the role and access editors.
   */
  @Authenticated({ permissions: [PERMISSIONS.ROLE_READ] })
  public searchPermissions(query: unknown) {
    return this.runValidated(searchQuerySchema, query, 'Failed to search permissions', (text) =>
      this.permissionService.searchPermissions(text),
    );
  }
}
