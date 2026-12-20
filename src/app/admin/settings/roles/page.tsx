import RoleSettingsTemplate from '@templates/RoleSettings/RoleSettingsTemplate';
import { createRoleAction, deleteRoleAction, updateRoleAction } from '@/app/actions/role';
import { searchPermissionsAction } from '@/app/actions/permission';
import { MOCK_PERMISSIONS, MOCK_ROLES } from '@templates/settings.mocks';

export const metadata = {
  title: 'Roles',
};

/** Settings › Roles: roles and the permissions they grant. */
export default function RoleSettingsPage() {
  // TODO(settings-backend): read roles and the permission count from
  // `roleController` instead of sample data, and pass only the actions the user may use.
  // The roles table pages too once custom roles can number in the hundreds.
  return (
    <>
      {/* TODO(settings-backend): remove with the sample data. */}
      <p className="text-muted-foreground mb-5 rounded-lg border border-dashed border-border px-3 py-2 text-xs">
        Sample data: users and roles aren&apos;t connected to the database yet.
      </p>
      <RoleSettingsTemplate
        roles={MOCK_ROLES}
        permissionCount={MOCK_PERMISSIONS.length}
        searchPermissionsAction={searchPermissionsAction}
        createRoleAction={createRoleAction}
        updateRoleAction={updateRoleAction}
        deleteRoleAction={deleteRoleAction}
      />
    </>
  );
}
