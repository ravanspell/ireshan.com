import type { Meta, StoryObj } from '@storybook/nextjs';

import Pagination from '@molecules/Pagination/Pagination';

/** 10 pages of 25. */
const meta: Meta<typeof Pagination> = {
  component: Pagination,
  args: {
    total: 240,
    page: 2,
    pageSize: 25,
    noun: 'users',
    hrefForPage: (page: number) => `?page=${page}`,
  },
};
export default meta;

type Story = StoryObj<typeof meta>;

/** Showing 26–50 of 240 users · < 1 2 3 ... 10 > */
export const EndEllipsis: Story = {};

/** < 1 ... 4 5 6 ... 10 > */
export const BothEllipses: Story = {
  args: { page: 5 },
};

/** Previous is disabled. */
export const FirstPage: Story = {
  args: { page: 1 },
};

/** Next is disabled. */
export const LastPage: Story = {
  args: { page: 10 },
};

/** Few pages: all shown, no ellipsis. */
export const FewPages: Story = {
  args: { total: 70, page: 1 },
};

/** Everything fits: the count shows, the links don't. */
export const OnePage: Story = {
  args: { total: 12, page: 1 },
};

/** Renders nothing: the list's empty state covers it. */
export const NoResults: Story = {
  args: { total: 0, page: 1 },
};
