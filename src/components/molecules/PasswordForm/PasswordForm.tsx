'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import Input from '@atoms/Input/Input';
import FormStatus from '@molecules/FormStatus/FormStatus';
import SubmitButton from '@molecules/SubmitButton/SubmitButton';
import SettingsSection from '@molecules/SettingsSection/SettingsSection';
import { changePasswordSchema, type ChangePasswordData } from '@modules/auth/auth.dto';
import { applyActionErrors, type ActionResult } from '@/lib/form-errors';

export interface PasswordFormProps {
  changePasswordAction: (data: ChangePasswordData) => Promise<ActionResult>;
}

const EMPTY: ChangePasswordData = { currentPassword: '', newPassword: '', confirmPassword: '' };

/** Settings › Account: change the password, after confirming the current one. */
const PasswordForm = ({ changePasswordAction }: PasswordFormProps) => {
  const [formError, setFormError] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ChangePasswordData>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY,
    mode: 'onBlur',
  });

  const onSubmit = async (data: ChangePasswordData) => {
    setFormError(null);
    setChanged(false);

    const result = await changePasswordAction(data);
    if (!result.success) {
      setFormError(
        applyActionErrors(
          result,
          setError,
          ['currentPassword', 'newPassword', 'confirmPassword'],
          'Your password could not be changed.',
        ),
      );
      return;
    }

    // Passwords never stay in the form after use.
    reset(EMPTY);
    setChanged(true);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate data-testid="password-form">
      <SettingsSection
        id="password"
        title="Password"
        description="Use at least 8 characters. Changing it signs you out everywhere else."
        footer={
          <>
            <FormStatus
              error={formError}
              success={changed && !isDirty ? 'Password changed.' : null}
              className="mr-auto"
              testId="password-status"
            />
            <SubmitButton
              loading={isSubmitting}
              loadingText="Changing..."
              disabled={!isDirty}
              data-testid="password-save"
            >
              Change password
            </SubmitButton>
          </>
        }
      >
        <div className="flex max-w-md flex-col gap-4">
          <Input
            label="Current password"
            type="password"
            autoComplete="current-password"
            disabled={isSubmitting}
            error={errors.currentPassword?.message}
            testId="password-current"
            {...register('currentPassword')}
          />
          <Input
            label="New password"
            type="password"
            autoComplete="new-password"
            disabled={isSubmitting}
            error={errors.newPassword?.message}
            testId="password-new"
            {...register('newPassword')}
          />
          <Input
            label="Confirm new password"
            type="password"
            autoComplete="new-password"
            disabled={isSubmitting}
            error={errors.confirmPassword?.message}
            testId="password-confirm"
            {...register('confirmPassword')}
          />
        </div>
      </SettingsSection>
    </form>
  );
};

export default PasswordForm;
