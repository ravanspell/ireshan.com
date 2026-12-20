import { authController, userController } from '@lib/composition';
import UserSettingsTemplate from '@templates/UserSettings/UserSettingsTemplate';
import { updateUserAccessAction } from '@/app/actions/user';
import { searchPermissionsAction } from '@/app/actions/permission';
import { searchRolesAction } from '@/app/actions/role';
import { listUsersSchema } from '@modules/user/user.dto';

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
  const [result, current] = await Promise.all([
    userController.listUsers(query),
    authController.getCurrentUser(),
  ]);

  return (
    <UserSettingsTemplate
      users={result.success ? result.data : { items: [], total: 0, page: query.page, pageSize: 0 }}
      query={query.q}
      currentUserId={current.success ? current.data?.id : undefined}
      error={result.success ? undefined : (result.error ?? 'Users couldn’t be loaded.')}
      searchRolesAction={searchRolesAction}
      searchPermissionsAction={searchPermissionsAction}
      updateUserAccessAction={updateUserAccessAction}
    />
  );
}
