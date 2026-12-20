import type { ComponentProps, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/atoms/empty';
import { cn } from '@/lib/utils';

export interface EmptyStateProps extends Omit<ComponentProps<typeof Empty>, 'title' | 'children'> {
  title: ReactNode;
  /** What to do about it, e.g. "Search above to add some." */
  description?: ReactNode;
  /** Shown in a tile above the title. */
  icon?: LucideIcon;
  /** A next step, e.g. a "New post" button. */
  action?: ReactNode;
  /** `sm` for tight spaces such as a sheet or a list; `default` for a page or a table. */
  size?: 'sm' | 'default';
  testId?: string;
}

/**
 * The placeholder for something with nothing in it yet: an empty list, a
 * search without results. Built on the shadcn `Empty` atom; other props
 * (id, aria-*) go to it.
 *
 * @example
 * ```tsx
 * <EmptyState icon={FileClock} title="No drafts right now"
 *   description="Start something new and it will wait here."
 *   action={<LinkButton href={ROUTES.ADMIN.EDITOR} label="New post" />} />
 * ```
 */
const EmptyState = (props: EmptyStateProps) => {
  const {
    title,
    description,
    icon: Icon,
    action,
    size = 'default',
    testId,
    className,
    ...emptyProps
  } = props;
  const small = size === 'sm';

  return (
    <Empty
      className={cn('border border-border', small ? 'gap-3 p-5 md:p-6' : 'gap-4', className)}
      data-testid={testId}
      {...emptyProps}
    >
      <EmptyHeader className={cn(small && 'gap-1')}>
        {Icon && (
          <EmptyMedia
            variant="icon"
            className={cn(small && 'mb-1 size-9 [&_svg:not([class*="size-"])]:size-5')}
          >
            <Icon aria-hidden="true" />
          </EmptyMedia>
        )}
        <EmptyTitle className={cn(small ? 'text-sm' : 'text-base font-semibold')}>
          {title}
        </EmptyTitle>
        {description && (
          <EmptyDescription className={cn(small && 'text-xs')}>{description}</EmptyDescription>
        )}
      </EmptyHeader>
      {action && <EmptyContent>{action}</EmptyContent>}
    </Empty>
  );
};

export default EmptyState;
