'use server';

import type { ControllerResult } from '@lib/core/base.controller';
import type { CreateRoleData, UpdateRoleData } from '@modules/role/role.dto';
import type { RoleOption } from '@modules/role/role.model';
import { mockSearchRoles } from '@templates/settings.mocks';

// TODO(settings-backend): forward to `roleController` once it exists. Until
// then the writes refuse, so the role editor never pretends to save, and the
// search reads sample data.

const NOT_CONNECTED = 'Saving roles isn’t connected yet.';

/** Server Action: Create Role - a custom role with the given permissions. */
export async function createRoleAction(input: CreateRoleData): Promise<ControllerResult<never>> {
  void input;
  return { success: false, error: NOT_CONNECTED };
}

/** Server Action: Update Role - replaces a role's name, description and permissions. */
export async function updateRoleAction(input: UpdateRoleData): Promise<ControllerResult<never>> {
  void input;
  return { success: false, error: NOT_CONNECTED };
}

/** Server Action: Delete Role - a custom role; built-in roles can't be deleted. */
export async function deleteRoleAction(id: string): Promise<ControllerResult<never>> {
  void id;
  return { success: false, error: NOT_CONNECTED };
}

/**
 * Server Action: Search Roles - up to `SEARCH_RESULT_LIMIT` roles matching
 * `query`, for the access editor. Will require `user:write`.
 */
export async function searchRolesAction(query: string): Promise<ControllerResult<RoleOption[]>> {
  return mockSearchRoles(query);
}
