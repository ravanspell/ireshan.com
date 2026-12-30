import type { Meta, StoryObj } from '@storybook/nextjs';
import { KeyRound } from 'lucide-react';
import { fn } from 'storybook/test';

import SelectionList, { type SelectionListProps } from '@molecules/SelectionList/SelectionList';
import { permissionOption, type PermissionPickerOption } from '@molecules/SearchPicker/options';
import { MOCK_PERMISSIONS } from '@templates/settings.mocks';

type Props = SelectionListProps<PermissionPickerOption>;

const meta: Meta<Props> = {
  component: SelectionList,
  render: (args) => (
    <div className="max-w-lg">
      <SelectionList {...args} />
    </div>
  ),
  args: {
    label: 'Permissions',
    items: MOCK_PERMISSIONS.slice(0, 3).map(permissionOption),
    onRemove: fn(),
    empty: {
      title: 'No permissions yet',
      description: 'Search above to add some.',
      icon: KeyRound,
    },
  },
};
export default meta;

type Story = StoryObj<typeof meta>;

/** Each permission in words, its key under it, with a remove button. */
export const Default: Story = {};

export const Empty: Story = {
  args: { items: [] },
};

/** Past 8 items the rest hide behind "Show all". */
export const Many: Story = {
  args: { items: MOCK_PERMISSIONS.map(permissionOption) },
};

/** A tag per item, e.g. a permission a chosen role also gives. */
export const WithNotes: Story = {
  args: { note: (item) => (item.value === 'post:read' ? 'From editor' : undefined) },
};

/** No remove buttons, e.g. a read-only role or while saving. */
export const ReadOnly: Story = {
  args: { disabled: true },
};
