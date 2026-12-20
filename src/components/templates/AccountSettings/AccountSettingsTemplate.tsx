import ProfileForm from '@molecules/ProfileForm/ProfileForm';
import PasswordForm from '@molecules/PasswordForm/PasswordForm';
import type { ActionResult } from '@/lib/form-errors';
import type { ChangePasswordData, UpdateProfileData } from '@modules/auth/auth.dto';

export interface AccountSettingsTemplateProps {
  /** The signed-in user's profile. Empty strings for unset fields. */
  profile: UpdateProfileData & { email: string };
  saveProfileAction: (data: UpdateProfileData) => Promise<ActionResult>;
  changePasswordAction: (data: ChangePasswordData) => Promise<ActionResult>;
}

/** Settings › Account: the signed-in user's profile and password. */
const AccountSettingsTemplate = (props: AccountSettingsTemplateProps) => {
  const { profile, saveProfileAction, changePasswordAction } = props;
  const { email, ...defaultValues } = profile;

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <ProfileForm
        email={email}
        defaultValues={defaultValues}
        saveProfileAction={saveProfileAction}
      />
      <PasswordForm changePasswordAction={changePasswordAction} />
    </div>
  );
};

export default AccountSettingsTemplate;
