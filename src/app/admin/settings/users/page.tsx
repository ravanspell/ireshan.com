import UserSettingsTemplate from '@templates/UserSettings/UserSettingsTemplate';
import { updateUserAccessAction } from '@/app/actions/user';
import { searchPermissionsAction } from '@/app/actions/permission';
import { searchRolesAction } from '@/app/actions/role';
import { listUsersSchema } from '@modules/user/user.dto';
import { mockUsersPage } from '@templates/settings.mocks';

export const metadata = {
  title: 'Users',
};

/** Settings › Users: who has access, searchable and paged through `?q=` and `?page=`. */
export default async function UserSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  const query = listUsersSchema.parse(await searchParams);

  // TODO(settings-backend): read users from `userController` instead of sample data.
  return (
    <>
      {/* TODO(settings-backend): remove with the sample data. */}
      <p className="text-muted-foreground mb-5 rounded-lg border border-dashed border-border px-3 py-2 text-xs">
        Sample data: users and roles aren&apos;t connected to the database yet.
      </p>
      <UserSettingsTemplate
        users={mockUsersPage(query)}
        query={query.q}
        searchRolesAction={searchRolesAction}
        searchPermissionsAction={searchPermissionsAction}
        updateUserAccessAction={updateUserAccessAction}
      />
    </>
  );
}
