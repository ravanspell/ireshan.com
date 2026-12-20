import { roleController } from '@lib/composition';
import RoleSettingsTemplate from '@templates/RoleSettings/RoleSettingsTemplate';
import { createRoleAction, deleteRoleAction, updateRoleAction } from '@/app/actions/role';
import { searchPermissionsAction } from '@/app/actions/permission';

export const metadata = {
  title: 'Roles',
};

/** Settings › Roles: roles and the permissions they grant. */
export default async function RoleSettingsPage() {
  const result = await roleController.listRoles();

  return (
    <RoleSettingsTemplate
      roles={result.success ? result.data.roles : []}
      permissionCount={result.success ? result.data.permissionCount : 0}
      error={result.success ? undefined : (result.error ?? 'Roles couldn’t be loaded.')}
      searchPermissionsAction={searchPermissionsAction}
      createRoleAction={createRoleAction}
      updateRoleAction={updateRoleAction}
      deleteRoleAction={deleteRoleAction}
    />
  );
}
