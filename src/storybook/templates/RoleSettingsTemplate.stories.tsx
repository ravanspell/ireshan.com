import type { Meta, StoryObj } from '@storybook/nextjs';
import { fn } from 'storybook/test';

import RoleSettingsTemplate from '@templates/RoleSettings/RoleSettingsTemplate';
import {
  MOCK_PERMISSIONS,
  mockGetRole,
  mockRolesPage,
  mockSearchPermissions,
} from '@templates/settings.mocks';

const succeed = async () => ({ success: true as const, data: undefined });

const meta: Meta<typeof RoleSettingsTemplate> = {
  component: RoleSettingsTemplate,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    roles: mockRolesPage({ q: '', page: 1 }),
    query: '',
    getRoleAction: fn(mockGetRole),
    permissionCount: MOCK_PERMISSIONS.length,
    searchPermissionsAction: fn(mockSearchPermissions),
    createRoleAction: fn(succeed),
    updateRoleAction: fn(succeed),
    deleteRoleAction: fn(succeed),
  },
};
export default meta;

type Story = StoryObj<typeof meta>;

/** Built-in roles can't be deleted; `admin` opens read-only. */
export const Default: Story = {};

/** Someone who may view roles but not change them: no "New role", no delete, read-only editor. */
export const ReadOnly: Story = {
  args: {
    createRoleAction: undefined,
    updateRoleAction: undefined,
    deleteRoleAction: undefined,
  },
};

/** Creating a role fails on a name that's taken. */
export const DuplicateName: Story = {
  args: {
    createRoleAction: fn(async () => ({
      success: false as const,
      errors: { name: 'A role with this name already exists' },
    })),
  },
};

/** A search with no matching role. */
export const NoMatches: Story = {
  args: { roles: mockRolesPage({ q: 'billing', page: 1 }), query: 'billing' },
};

/** Opening a role whose permissions fail to load. */
export const RoleLoadError: Story = {
  args: {
    getRoleAction: fn(async () => ({
      success: false as const,
      error: 'This role couldn’t be loaded.',
    })),
  },
};

export const LoadError: Story = {
  args: { error: 'Roles could not be loaded.' },
};
