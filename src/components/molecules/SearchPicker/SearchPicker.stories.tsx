import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import type { Meta, StoryObj } from '@storybook/nextjs';

import SearchPicker, { type SearchPickerProps } from './SearchPicker';
import { permissionKeyOption, permissionOption, type PermissionPickerOption } from './options';
import { MOCK_PERMISSIONS, mockSearchPermissions } from '@templates/settings.mocks';

type Props = SearchPickerProps<PermissionPickerOption>;

/** Holds `value`, so the story can be clicked through. */
const Controlled = (props: Props) => {
  const [value, setValue] = useState(props.value);
  return <SearchPicker {...props} value={value} onChange={setValue} />;
};

/** Like the Server Action: a short round trip, then up to 20 matches. */
const search: Props['search'] = (query) =>
  new Promise((resolve) =>
    setTimeout(async () => {
      const result = await mockSearchPermissions(query);
      resolve({ success: true, data: result.data.map(permissionOption) });
    }, 300),
  );

const meta: Meta<Props> = {
  component: SearchPicker,
  render: (args) => (
    <div className="max-w-lg pb-80">
      <Controlled {...args} />
    </div>
  ),
  args: {
    id: 'story',
    label: 'Permissions',
    description: 'Everyone with this role gets all of these.',
    value: ['post:read', 'post:write'].map(permissionKeyOption),
    onChange: () => {},
    search,
    placeholder: 'Search permissions, e.g. post or publish',
    monospace: true,
  },
};
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Empty: Story = {
  args: {
    value: [],
    empty: {
      title: 'No permissions yet',
      description: 'Search above to add some.',
      icon: KeyRound,
    },
  },
};

/** More chosen than fit: collapsed behind "Show all". */
export const ManySelected: Story = {
  args: { value: MOCK_PERMISSIONS.map(permissionOption) },
};

/** Permissions a chosen role already gives can't be added again. */
export const WithLocked: Story = {
  args: {
    lockedReason: (option) =>
      ['post:read', 'tag:read'].includes(option.value) ? 'From editor' : undefined,
    value: [permissionKeyOption('post:publish')],
  },
};

export const SearchFails: Story = {
  args: { search: async () => ({ success: false, error: 'Search failed. Try again.' }) },
};

export const Disabled: Story = {
  args: { disabled: true },
};
