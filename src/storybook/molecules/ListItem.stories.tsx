import type { Meta, StoryObj } from '@storybook/nextjs';
import { Check, KeyRound, X } from 'lucide-react';

import ListItem from '@molecules/ListItem/ListItem';
import { Button } from '@/components/atoms/button';
import { ItemGroup, ItemSeparator } from '@/components/atoms/item';

const meta: Meta<typeof ListItem> = {
  component: ListItem,
  render: (args) => (
    <div className="max-w-lg overflow-hidden rounded-lg border border-border">
      <ListItem {...args} />
    </div>
  ),
  args: {
    title: 'post:publish',
    description: 'Change whether a post is live: publish or unpublish.',
    monospace: true,
  },
};
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithBadge: Story = {
  args: { badge: 'From editor' },
};

export const WithMediaAndActions: Story = {
  args: {
    media: <KeyRound className="text-muted-foreground size-4" />,
    actions: (
      <Button variant="ghost" size="icon-xs" aria-label="Remove post:publish">
        <X aria-hidden="true" />
      </Button>
    ),
  },
};

/** A row that can't be acted on, e.g. a permission a role already gives. */
export const Muted: Story = {
  args: { muted: true, badge: 'From editor', media: <Check className="text-primary size-4" /> },
};

/** Several rows, as lists use it. */
export const InAList: Story = {
  render: () => (
    <ItemGroup
      aria-label="Roles"
      className="max-w-lg overflow-hidden rounded-lg border border-border"
    >
      <ListItem
        role="listitem"
        title="admin"
        badge="Built-in · 14 permissions"
        description="Full access."
      />
      <ItemSeparator />
      <ListItem
        role="listitem"
        title="editor"
        badge="Built-in · 6 permissions"
        description="Writes and edits posts."
      />
      <ItemSeparator />
      <ListItem
        role="listitem"
        title="reviewer"
        badge="3 permissions"
        description="Reads drafts and decides when they go live."
      />
    </ItemGroup>
  ),
};
