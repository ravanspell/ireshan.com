import type { Meta, StoryObj } from '@storybook/nextjs';
import { fn } from 'storybook/test';

import UserSettingsTemplate from '@templates/UserSettings/UserSettingsTemplate';
import {
  MOCK_USERS,
  mockSearchPermissions,
  mockSearchRoles,
  mockUsersPage,
} from '@templates/settings.mocks';

/** Answers like a Server Action would: after a short round trip. */
const slow =
  <A extends unknown[], R>(fn: (...args: A) => Promise<R>) =>
  (...args: A) =>
    new Promise<R>((resolve) => setTimeout(() => resolve(fn(...args)), 300));

const meta: Meta<typeof UserSettingsTemplate> = {
  component: UserSettingsTemplate,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    users: mockUsersPage({ q: '', page: 1 }),
    query: '',
    searchRolesAction: fn(slow(mockSearchRoles)),
    searchPermissionsAction: fn(slow(mockSearchPermissions)),
    currentUserId: MOCK_USERS[0]!.id,
    updateUserAccessAction: fn(async () => ({ success: true as const, data: undefined })),
  },
};
export default meta;

type Story = StoryObj<typeof meta>;

/** First page of users. "Manage access" opens the editor. */
export const Default: Story = {};

/** The last, partly filled page. */
export const LastPage: Story = {
  args: { users: mockUsersPage({ q: '', page: 2 }) },
};

export const SearchWithResults: Story = {
  args: { query: 'ha', users: mockUsersPage({ q: 'ha', page: 1 }) },
};

export const SearchWithoutResults: Story = {
  args: { query: 'nobody', users: mockUsersPage({ q: 'nobody', page: 1 }) },
};

/** Someone who may view users but not change their access: no "Manage access". */
export const ReadOnly: Story = {
  args: { updateUserAccessAction: undefined },
};

/** Saving access fails, e.g. the editor tried to grant a permission they don't hold. */
export const SaveFails: Story = {
  args: {
    updateUserAccessAction: fn(async () => ({
      success: false as const,
      error: 'You can only grant roles and permissions you hold yourself.',
    })),
  },
};

export const LoadError: Story = {
  args: { error: 'Users could not be loaded.' },
};
