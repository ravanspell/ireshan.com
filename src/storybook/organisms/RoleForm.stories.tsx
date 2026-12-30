import type { Meta, StoryObj } from '@storybook/nextjs';
import { fn } from 'storybook/test';

import RoleForm from '@organisms/RoleForm/RoleForm';
import { MOCK_ROLE_DETAILS, mockSearchPermissions } from '@templates/settings.mocks';

const succeed = async () => ({ success: true as const, data: undefined });
const role = (name: string) => MOCK_ROLE_DETAILS.find((candidate) => candidate.name === name)!;

const meta: Meta<typeof RoleForm> = {
  component: RoleForm,
  // The form fills a `SideSheet`; this frame stands in for one.
  render: (args) => (
    <div className="flex h-160 max-w-lg flex-col rounded-lg border border-border">
      <RoleForm {...args} />
    </div>
  ),
  args: {
    role: null,
    label: 'New role',
    searchPermissions: fn(mockSearchPermissions),
    createRole: fn(succeed),
    updateRole: fn(succeed),
    onSaved: fn(),
    onCancel: fn(),
    onBusyChange: fn(),
  },
};
export default meta;

type Story = StoryObj<typeof meta>;

export const New: Story = {};

/** A built-in role keeps its name; its permissions can change. */
export const EditBuiltIn: Story = {
  args: { role: role('editor'), label: 'Edit editor' },
};

export const EditCustom: Story = {
  args: { role: role('reviewer'), label: 'Edit reviewer' },
};

/** `admin` always holds every permission, so nothing can change. */
export const Locked: Story = {
  args: { role: role('admin'), label: 'admin' },
};

/** Someone who may view roles but not edit them. */
export const ReadOnly: Story = {
  args: { role: role('reviewer'), label: 'reviewer', readOnly: true },
};

/** The server refuses the name. */
export const DuplicateName: Story = {
  args: {
    createRole: fn(async () => ({
      success: false as const,
      errors: { name: 'A role named "reviewer" already exists' },
    })),
  },
};
