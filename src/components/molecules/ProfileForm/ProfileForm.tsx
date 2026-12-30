'use client';

import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Input from '@atoms/Input/Input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/atoms/avatar';
import FormStatus from '@molecules/FormStatus/FormStatus';
import SubmitButton from '@molecules/SubmitButton/SubmitButton';
import SettingsSection from '@molecules/SettingsSection/SettingsSection';
import { updateProfileSchema, type UpdateProfileData } from '@modules/auth/auth.dto';
import { applyActionErrors, type ActionResult } from '@/lib/form-errors';
import { initials } from '@/lib/utils';

export interface ProfileFormProps {
  /** Shown, not edited: changing it needs Supabase's confirmation email. */
  email: string;
  defaultValues: UpdateProfileData;
  saveProfileAction: (data: UpdateProfileData) => Promise<ActionResult>;
}

/** Settings › Account: display name and avatar, with a live avatar preview. */
const ProfileForm = ({ email, defaultValues, saveProfileAction }: ProfileFormProps) => {
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    control,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<UpdateProfileData>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues,
    mode: 'onBlur',
  });

  // For the avatar preview.
  const [name, avatarUrl] = useWatch({ control, name: ['name', 'avatarUrl'] });

  const onSubmit = async (data: UpdateProfileData) => {
    setFormError(null);
    setSaved(false);

    const result = await saveProfileAction(data);
    if (!result.success) {
      setFormError(
        applyActionErrors(
          result,
          setError,
          ['name', 'avatarUrl'],
          'Your profile could not be saved.',
        ),
      );
      return;
    }

    // The saved values become the new baseline, so the button disables again.
    reset(data);
    setSaved(true);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate data-testid="profile-form">
      <SettingsSection
        id="profile"
        title="Profile"
        description="How you appear in the admin, and on posts you write."
        footer={
          <>
            <FormStatus
              error={formError}
              success={saved && !isDirty ? 'Profile saved.' : null}
              className="mr-auto"
              testId="profile-status"
            />
            <SubmitButton
              loading={isSubmitting}
              loadingText="Saving..."
              disabled={!isDirty}
              data-testid="profile-save"
            >
              Save profile
            </SubmitButton>
          </>
        }
      >
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <Avatar className="size-16 rounded-full border border-border">
            {/* `key` retries the image when the URL changes after a failed load. */}
            {avatarUrl && <AvatarImage key={avatarUrl} src={avatarUrl} alt="Avatar preview" />}
            <AvatarFallback className="text-lg">{initials(name || email)}</AvatarFallback>
          </Avatar>

          <div className="flex flex-1 flex-col gap-4">
            <Input
              label="Display name"
              autoComplete="name"
              disabled={isSubmitting}
              error={errors.name?.message}
              testId="profile-name"
              {...register('name')}
            />
            <Input
              label="Avatar URL"
              type="url"
              inputMode="url"
              placeholder="https://"
              disabled={isSubmitting}
              error={errors.avatarUrl?.message}
              hint="A link to a square image. Leave it empty to show your initials."
              testId="profile-avatar-url"
              {...register('avatarUrl')}
            />
            <Input
              label="Email"
              type="email"
              value={email}
              readOnly
              hint="Your sign-in email can't be changed here."
              testId="profile-email"
            />
          </div>
        </div>
      </SettingsSection>
    </form>
  );
};

export default ProfileForm;
