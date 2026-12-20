import type { Meta, StoryObj } from '@storybook/nextjs';
import { fn } from 'storybook/test';

import RoleSettingsTemplate from './RoleSettingsTemplate';
import { MOCK_PERMISSIONS, MOCK_ROLES, mockSearchPermissions } from '../settings.mocks';

const succeed = async () => ({ success: true as const, data: undefined });

const meta: Meta<typeof RoleSettingsTemplate> = {
  component: RoleSettingsTemplate,
  parameters: { nextjs: { appDirectory: true } },
  args: {
    roles: MOCK_ROLES,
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

export const LoadError: Story = {
  args: { error: 'Roles could not be loaded.' },
};
