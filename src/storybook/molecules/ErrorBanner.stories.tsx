import type { Meta, StoryObj } from '@storybook/nextjs';
import { fn } from 'storybook/test';

import ErrorBanner from '@molecules/ErrorBanner/ErrorBanner';

const meta: Meta<typeof ErrorBanner> = {
  component: ErrorBanner,
  args: {
    onDismiss: fn(),
    notice: { message: 'Post not found', code: 'PST-N-0001' },
  },
};
export default meta;

type Story = StoryObj<typeof meta>;

/** A failure with a module error code. */
export const Default: Story = {};

/** A longer message wraps instead of being cut off. */
export const LongMessage: Story = {
  args: {
    notice: {
      message: 'This post has been published since the list loaded. Unpublish it first.',
      code: 'PST-C-0002',
    },
  },
};

/** Unexpected: the reference matches the server log line. */
export const Unexpected: Story = {
  args: {
    notice: {
      message: 'Failed to delete draft',
      code: 'SYS-S-0001',
      reference: '7f3a2c91',
    },
  },
};

/** The request never reached the server. */
export const Offline: Story = {
  args: {
    notice: {
      message: 'Couldn’t reach the server. Check your connection and try again.',
      code: 'SYS-E-0001',
    },
  },
};
