import type { Meta, StoryObj } from '@storybook/nextjs';

import SubmitButton from '@molecules/SubmitButton/SubmitButton';

const meta: Meta<typeof SubmitButton> = {
  component: SubmitButton,
  args: {
    children: 'Save profile',
    loadingText: 'Saving…',
  },
};
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** While the submit is in flight: spinner, loading text, disabled. */
export const Loading: Story = {
  args: { loading: true },
};

/** Keeps its label while loading when no `loadingText` is given. */
export const LoadingWithoutText: Story = {
  args: { loading: true, loadingText: undefined },
};

export const Disabled: Story = {
  args: { disabled: true },
};

export const Destructive: Story = {
  args: {
    variant: 'destructive',
    children: 'Delete role',
    loadingText: 'Deleting…',
    loading: true,
  },
};
