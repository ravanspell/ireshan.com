import type { ComponentProps, ReactNode } from 'react';
import { Badge } from '@/components/atoms/badge';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from '@/components/atoms/item';
import { cn } from '@/lib/utils';

export interface ListItemProps extends Omit<ComponentProps<typeof Item>, 'title' | 'children'> {
  title: ReactNode;
  /** Secondary line under the title. Clamped to two lines. */
  description?: ReactNode;
  /** An identifier under the title, in small monospace, e.g. a permission key. */
  code?: ReactNode;
  /** Short tag after the title, e.g. "Built-in" or "From editor". */
  badge?: ReactNode;
  /** Leading icon or avatar. */
  media?: ReactNode;
  /** Trailing controls, e.g. a remove button or a menu. */
  actions?: ReactNode;
  /** Renders the title in monospace, for keys such as `post:write`. */
  monospace?: boolean;
  /** Dims the row, for one that can't be acted on. */
  muted?: boolean;
  testId?: string;
}

/**
 * One row of a list: title, optional badge, code and description, with a leading
 * icon and trailing actions. Built on the shadcn `Item` atom; every other
 * prop (role, aria-*, onClick, size, variant) goes to it, so the row can be a
 * plain list item, a listbox option or a link (`asChild`).
 *
 * @example
 * ```tsx
 * <ListItem role="listitem" title="editor" badge="Built-in" description="Writes posts."
 *   actions={<Button size="icon-xs" aria-label="Remove editor"><X /></Button>} />
 * ```
 */
const ListItem = (props: ListItemProps) => {
  const {
    title,
    description,
    code,
    badge,
    media,
    actions,
    monospace = false,
    muted = false,
    testId,
    className,
    size = 'sm',
    ...itemProps
  } = props;

  return (
    <Item
      size={size}
      className={cn(
        'flex-nowrap items-start rounded-none px-3 py-2.5',
        muted && 'opacity-60',
        className,
      )}
      data-testid={testId}
      {...itemProps}
    >
      {media && (
        <ItemMedia aria-hidden="true" className="mt-0.5">
          {media}
        </ItemMedia>
      )}
      <ItemContent className="min-w-0 gap-0.5">
        <ItemTitle className="flex-wrap">
          <span className={cn(monospace && 'font-mono text-[13px]')}>{title}</span>
          {badge && (
            <Badge variant="outline" className="text-muted-foreground font-normal">
              {badge}
            </Badge>
          )}
        </ItemTitle>
        {code && <code className="text-muted-foreground font-mono text-[11px]">{code}</code>}
        {description && <ItemDescription className="text-xs">{description}</ItemDescription>}
      </ItemContent>
      {actions && <ItemActions className="shrink-0">{actions}</ItemActions>}
    </Item>
  );
};

export default ListItem;
