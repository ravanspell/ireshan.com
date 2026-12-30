import type { Meta, StoryObj } from '@storybook/nextjs';
import { fn } from 'storybook/test';

import SideSheet, { SideSheetBody, SideSheetFooter } from '@molecules/SideSheet/SideSheet';
import { Button } from '@/components/atoms/button';
import FormStatus from '@molecules/FormStatus/FormStatus';

const meta: Meta<typeof SideSheet> = {
  component: SideSheet,
  args: {
    open: true,
    onOpenChange: fn(),
    title: 'Edit role',
    description: 'Changes apply from the next request.',
    children: (
      <>
        <SideSheetBody>
          {Array.from({ length: 4 }, (_, index) => (
            <p key={index} className="text-muted-foreground text-sm">
              Field {index + 1}
            </p>
          ))}
        </SideSheetBody>
        <SideSheetFooter>
          <Button variant="outline">Cancel</Button>
          <Button>Save</Button>
        </SideSheetFooter>
      </>
    ),
  },
};
export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

/** Something about the subject under the title, e.g. who the panel edits. */
export const WithHeaderContent: Story = {
  args: {
    headerContent: (
      <div className="bg-muted/40 rounded-lg border border-border p-3 text-sm">ada@example.com</div>
    ),
  },
};

/** Saving: Escape, the overlay and the close button are ignored. */
export const Busy: Story = {
  args: {
    busy: true,
    children: (
      <>
        <SideSheetBody />
        <SideSheetFooter>
          <Button disabled>Saving…</Button>
        </SideSheetFooter>
      </>
    ),
  },
};

/** The footer's status takes the space on the left. */
export const WithError: Story = {
  args: {
    children: (
      <>
        <SideSheetBody />
        <SideSheetFooter>
          <FormStatus error="This role could not be saved." className="mr-auto" />
          <Button variant="outline">Cancel</Button>
          <Button>Save</Button>
        </SideSheetFooter>
      </>
    ),
  },
};
