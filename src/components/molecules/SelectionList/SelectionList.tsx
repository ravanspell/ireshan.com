'use client';

import { Fragment, useState } from 'react';
import { Inbox, X } from 'lucide-react';
import { Button } from '@/components/atoms/button';
import { ItemGroup, ItemSeparator } from '@/components/atoms/item';
import EmptyState, { type EmptyStateProps } from '@molecules/EmptyState/EmptyState';
import ListItem from '@molecules/ListItem/ListItem';
import type { PickerOption } from '@molecules/SearchPicker/SearchPicker';

export interface SelectionListProps<T extends PickerOption> {
  /** What the items are, e.g. "Permissions". Names the list for screen readers. */
  label: string;
  items: T[];
  /** Removes an item. Omit, or set `disabled`, for a read-only list. */
  onRemove?: (item: T) => void;
  /** A tag on an item, e.g. "From editor" for a permission a chosen role also gives. */
  note?: (item: T) => string | undefined;
  /** Hides the remove buttons, e.g. for a read-only role or while saving. */
  disabled?: boolean;
  /** Shown when there are no items. */
  empty?: Pick<EmptyStateProps, 'title' | 'description' | 'icon'>;
  testId?: string;
}

/** Items shown before "Show all", so a role with hundreds of permissions stays short. */
const COLLAPSED_COUNT = 8;

/**
 * The items chosen in a `SearchPicker`, each with a remove button. Long lists
 * collapse behind "Show all"; an empty one shows a placeholder.
 *
 * @example
 * ```tsx
 * <SearchPicker label="Permissions" value={chosen} onChange={setChosen} search={find} />
 * <SelectionList label="Permissions" items={chosen}
 *   onRemove={(item) => setChosen(chosen.filter((c) => c.value !== item.value))} />
 * ```
 */
function SelectionList<T extends PickerOption>(props: SelectionListProps<T>) {
  const {
    label,
    items,
    onRemove,
    note,
    disabled = false,
    empty = { title: 'None yet' },
    testId,
  } = props;
  const [expanded, setExpanded] = useState(false);

  if (items.length === 0) {
    return <EmptyState icon={Inbox} {...empty} size="sm" testId={testId && `${testId}-empty`} />;
  }

  const visible = expanded ? items : items.slice(0, COLLAPSED_COUNT);
  const removable = !!onRemove && !disabled;

  return (
    <div className="flex flex-col gap-1.5" data-testid={testId}>
      <ItemGroup
        aria-label={`Selected ${label.toLowerCase()}`}
        className="overflow-hidden rounded-lg border border-border"
      >
        {visible.map((item, index) => (
          <Fragment key={item.value}>
            {index > 0 && <ItemSeparator />}
            <ListItem
              role="listitem"
              title={item.label}
              code={item.code}
              badge={note?.(item) ?? item.note}
              description={item.description}
              actions={
                removable && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    className="text-muted-foreground -mr-1"
                    onClick={() => onRemove(item)}
                    aria-label={`Remove ${item.label}`}
                  >
                    <X aria-hidden="true" />
                  </Button>
                )
              }
              testId={testId && `${testId}-${item.value}`}
            />
          </Fragment>
        ))}
      </ItemGroup>
      {items.length > COLLAPSED_COUNT && (
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="text-muted-foreground self-start"
          onClick={() => setExpanded((current) => !current)}
          aria-expanded={expanded}
        >
          {expanded ? 'Show fewer' : `Show all ${items.length}`}
        </Button>
      )}
    </div>
  );
}

export default SelectionList;
