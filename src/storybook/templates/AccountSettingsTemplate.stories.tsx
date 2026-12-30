import type { Meta, StoryObj } from '@storybook/nextjs';
import { fn } from 'storybook/test';

import AccountSettingsTemplate from '@templates/AccountSettings/AccountSettingsTemplate';
import { mockNotConnected } from '@templates/settings.mocks';

const succeed = async () => ({ success: true as const, data: undefined });

const meta: Meta<typeof AccountSettingsTemplate> = {
  component: AccountSettingsTemplate,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    profile: { email: 'test@example.com', name: 'Test Admin', avatarUrl: '' },
    saveProfileAction: fn(succeed),
    changePasswordAction: fn(succeed),
  },
};
export default meta;

type Story = StoryObj<typeof meta>;

/** Saves succeed: edit a field and save to see the confirmation. */
export const Default: Story = {};

/** A user with no display name yet: the avatar falls back to the email's initials. */
export const NoDisplayName: Story = {
  args: { profile: { email: 'new.user@example.com', name: '', avatarUrl: '' } },
};

/** Every save fails, to show the error state. */
export const SaveFails: Story = {
  args: {
    saveProfileAction: fn(mockNotConnected),
    changePasswordAction: fn(async () => ({
      success: false as const,
      errors: { currentPassword: 'Your current password is incorrect' },
    })),
  },
};
