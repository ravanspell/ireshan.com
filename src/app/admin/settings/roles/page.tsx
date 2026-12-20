import { roleController } from '@lib/composition';
import RoleSettingsTemplate from '@templates/RoleSettings/RoleSettingsTemplate';
import {
  createRoleAction,
  deleteRoleAction,
  getRoleAction,
  updateRoleAction,
} from '@/app/actions/role';
import { searchPermissionsAction } from '@/app/actions/permission';
import { listRolesSchema } from '@modules/role/role.dto';

export const metadata = {
  title: 'Roles',
};

/** Settings › Roles: roles and how much they grant, searchable and paged through `?q=` and `?page=`. */
export default async function RoleSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const query = listRolesSchema.parse(await searchParams);
  const result = await roleController.listRoles(query);

  return (
    <RoleSettingsTemplate
      roles={
        result.success ? result.data.roles : { items: [], total: 0, page: query.page, pageSize: 0 }
      }
      query={query.q}
      permissionCount={result.success ? result.data.permissionCount : 0}
      error={result.success ? undefined : (result.error ?? 'Roles couldn’t be loaded.')}
      getRoleAction={getRoleAction}
      searchPermissionsAction={searchPermissionsAction}
      createRoleAction={createRoleAction}
      updateRoleAction={updateRoleAction}
      deleteRoleAction={deleteRoleAction}
    />
  );
}
