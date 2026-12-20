import { useCallback } from 'react';
import type { SearchAction } from '@/lib/search';
import type { PermissionInfo } from '@modules/permission/permission.model';
import type { RoleOption } from '@modules/role/role.model';
import type { PickerOption } from './SearchPicker';

export type PermissionPickerOption = PickerOption & { permission: PermissionInfo };
export type RolePickerOption = PickerOption & { role: RoleOption };

/** A permission as a picker row: its key, described. */
export function permissionOption(permission: PermissionInfo): PermissionPickerOption {
  return {
    value: permission.key,
    label: permission.key,
    description: permission.description,
    permission,
  };
}

/** A permission known only by key, e.g. one a saved role already grants. */
export function permissionKeyOption(key: string): PermissionPickerOption {
  return permissionOption({ key, description: null });
}

/** A role as a picker row, noting how much it grants. */
export function roleOption(role: RoleOption): RolePickerOption {
  const count = role.permissions.length;
  return {
    value: role.id,
    label: role.name,
    description: role.description,
    note: [role.builtIn ? 'Built-in' : null, count === 1 ? '1 permission' : `${count} permissions`]
      .filter(Boolean)
      .join(' · '),
    role,
  };
}

/**
 * Adapts a Server Action that finds domain items into one that finds picker
 * rows. Stable while `search` is, so the picker doesn't search again on every render.
 */
export function useOptionSearch<T, O extends PickerOption>(
  search: SearchAction<T>,
  toOption: (item: T) => O,
): SearchAction<O> {
  return useCallback(
    async (query: string) => {
      const result = await search(query);
      return result.success ? { success: true, data: result.data.map(toOption) } : result;
    },
    [search, toOption],
  );
}
