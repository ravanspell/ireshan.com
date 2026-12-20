'use server';

import type { ControllerResult } from '@lib/core/base.controller';
import type { PermissionInfo } from '@modules/permission/permission.model';
import { mockSearchPermissions } from '@templates/settings.mocks';

/**
 * Server Action: Search Permissions - up to `SEARCH_RESULT_LIMIT` permissions
 * matching `query`, for the role and access editors.
 *
 * TODO(settings-backend): forward to a permission controller (requires
 * `role:read` or `user:write`) instead of searching sample data.
 */
export async function searchPermissionsAction(
  query: string,
): Promise<ControllerResult<PermissionInfo[]>> {
  return mockSearchPermissions(query);
}
