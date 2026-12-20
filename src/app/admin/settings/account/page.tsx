import { authController } from '@lib/composition';
import { redirect } from 'next/navigation';
import AccountSettingsTemplate from '@templates/AccountSettings/AccountSettingsTemplate';
import { changePasswordAction, updateProfileAction } from '@/app/actions/auth';
import { ROUTES } from '@lib/constants/routes';

export const metadata = {
  title: 'Account settings',
};

/** Settings › Account: the signed-in user's profile and password. */
export default async function AccountSettingsPage() {
  const result = await authController.getCurrentUser();
  const user = result.success ? result.data : null;

  if (!user?.email) {
    redirect(ROUTES.LOGIN);
  }

  const meta = user.user_metadata ?? {};

  return (
    <AccountSettingsTemplate
      profile={{
        email: user.email,
        name: meta.full_name ?? meta.name ?? '',
        avatarUrl: meta.avatar_url ?? '',
      }}
      saveProfileAction={updateProfileAction}
      changePasswordAction={changePasswordAction}
    />
  );
}
