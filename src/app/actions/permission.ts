'use server';

import { permissionController } from '@lib/composition';
import type { ControllerResult } from '@lib/core/base.controller';
import type { PermissionInfo } from '@modules/permission/permission.model';

/** search permissions based on user input query */
export async function searchPermissionsAction(
  query: string,
): Promise<ControllerResult<PermissionInfo[]>> {
  return permissionController.searchPermissions(query);
}
