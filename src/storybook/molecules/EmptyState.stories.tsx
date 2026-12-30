import type { Meta, StoryObj } from '@storybook/nextjs';
import { FileClock, FilePlus2, KeyRound, SearchX } from 'lucide-react';

import EmptyState from '@molecules/EmptyState/EmptyState';
import LinkButton from '@atoms/LinkButton/LinkButton';

const meta: Meta<typeof EmptyState> = {
  component: EmptyState,
  render: (args) => (
    <div className="max-w-2xl">
      <EmptyState {...args} />
    </div>
  ),
  args: {
    icon: SearchX,
    title: 'No users match “zed”',
    description: 'Try part of their email address or name.',
  },
};
export default meta;

type Story = StoryObj<typeof meta>;

/** For a page or a table. */
export const Default: Story = {};

/** With a next step. */
export const WithAction: Story = {
  args: {
    icon: FileClock,
    title: 'No drafts right now',
    description:
      'Everything you have written is published. Start something new and it will wait here until you publish it.',
    action: <LinkButton href="#" label="New post" icon={FilePlus2} variant="primary" />,
  },
};

/** For tight spaces, such as a list in a sheet. */
export const Small: Story = {
  args: {
    size: 'sm',
    icon: KeyRound,
    title: 'No permissions yet',
    description: 'Search above to add some.',
  },
};

export const WithoutIcon: Story = {
  args: { icon: undefined, title: 'No posts published yet.', description: undefined },
};
