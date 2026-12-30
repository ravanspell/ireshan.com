import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import type { Meta, StoryObj } from '@storybook/nextjs';

import SearchPicker, { type SearchPickerProps } from '@molecules/SearchPicker/SearchPicker';
import { permissionOption, type PermissionPickerOption } from '@molecules/SearchPicker/options';
import SelectionList from '@molecules/SelectionList/SelectionList';
import { MOCK_PERMISSIONS, mockSearchPermissions } from '@templates/settings.mocks';

type Props = SearchPickerProps<PermissionPickerOption>;

const byKey = (...keys: string[]) =>
  MOCK_PERMISSIONS.filter((permission) => keys.includes(permission.key)).map(permissionOption);

/** Holds `value`, and lists it under the search the way the sheets do. */
const Controlled = (props: Props) => {
  const [value, setValue] = useState(props.value);
  return (
    <div className="flex flex-col gap-3">
      <SearchPicker {...props} value={value} onChange={setValue} />
      <SelectionList
        label={props.label}
        items={value}
        onRemove={(item) => setValue(value.filter((chosen) => chosen.value !== item.value))}
        note={props.lockedReason}
        disabled={props.disabled}
        empty={{
          title: 'No permissions yet',
          description: 'Search above to add some.',
          icon: KeyRound,
        }}
        testId="story-selected"
      />
    </div>
  );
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
    value: byKey('post:read', 'post:write'),
    onChange: () => {},
    search,
    placeholder: 'Search permissions, e.g. post or publish',
  },
};
export default meta;

type Story = StoryObj<typeof meta>;

/** Type to find permissions; chosen ones show ticked in the results. */
export const Default: Story = {};

export const NothingChosen: Story = {
  args: { value: [] },
};

/** More chosen than fit: the list collapses behind "Show all". */
export const ManySelected: Story = {
  args: { value: MOCK_PERMISSIONS.map(permissionOption) },
};

/** Permissions a chosen role already gives can't be added again. */
export const WithLocked: Story = {
  args: {
    lockedReason: (option) =>
      ['post:read', 'tag:read'].includes(option.value) ? 'From editor' : undefined,
    value: byKey('post:publish'),
  },
};

export const SearchFails: Story = {
  args: { search: async () => ({ success: false, error: 'Search failed. Try again.' }) },
};

export const Disabled: Story = {
  args: { disabled: true },
};
