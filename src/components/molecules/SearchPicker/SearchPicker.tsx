'use client';

import { Fragment, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, Inbox, LoaderCircle, Plus, Search, X, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/atoms/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/atoms/empty';
import { Input } from '@/components/atoms/input';
import { ItemGroup, ItemSeparator } from '@/components/atoms/item';
import ListItem from '@molecules/ListItem/ListItem';
import type { SearchAction } from '@/lib/search';
import { cn } from '@/lib/utils';

export interface PickerOption {
  /** Unique key, e.g. a role id or a permission key. */
  value: string;
  label: string;
  description?: string | null;
  /** Short tag after the label, e.g. "Built-in" or "6 permissions". */
  note?: string;
}

export interface PickerEmptyState {
  title: string;
  description?: string;
  icon?: LucideIcon;
}

export interface SearchPickerProps<T extends PickerOption> {
  /** Prefix for element ids. Unique on the page. */
  id: string;
  label: string;
  description?: string;
  /** The chosen items. Controlled: the caller owns them. */
  value: T[];
  onChange: (value: T[]) => void;
  /** Finds items to add. Called as the user types, and once with `''` to suggest some. */
  search: SearchAction<T>;
  /**
   * Why an item can't be picked, e.g. "From editor" for a permission a chosen
   * role already gives. Such results show the reason and stay locked.
   */
  lockedReason?: (item: T) => string | undefined;
  placeholder?: string;
  /** Hides search and removal, e.g. for a read-only role or while saving. */
  disabled?: boolean;
  /** Renders labels in monospace, for keys such as `post:write`. */
  monospace?: boolean;
  /** Shown when nothing is chosen. */
  empty?: PickerEmptyState;
  /** Message under the label when the form rejected the selection. */
  error?: string;
  testId?: string;
}

/** Chosen items shown before "Show all", so a role with hundreds of permissions stays short. */
const COLLAPSED_COUNT = 8;
/** Wait after the last keystroke before searching. */
const DEBOUNCE_MS = 200;

/**
 * Pick items from a list too long to show whole: the chosen ones are listed,
 * and more are found by searching on the server, a page of results at a time.
 * An ARIA combobox: arrows move through the results, Enter adds or removes
 * the highlighted one, Escape closes them.
 */
function SearchPicker<T extends PickerOption>(props: SearchPickerProps<T>) {
  const {
    id,
    label,
    description,
    value,
    onChange,
    search,
    lockedReason,
    placeholder = 'Search to add',
    disabled = false,
    monospace = false,
    empty = { title: 'None yet' },
    error,
    testId,
  } = props;

  const inputId = useId();
  const listId = `${id}-results`;
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [results, setResults] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const [expanded, setExpanded] = useState(false);
  // Only the newest search may update the results; slower, older ones are dropped.
  const latestRequest = useRef(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const chosen = new Set(value.map((item) => item.value));

  useEffect(() => {
    if (!open) return;
    const request = ++latestRequest.current;
    const timer = setTimeout(async () => {
      setLoading(true);
      setSearchError(null);
      const result = await search(query).catch(() => null);
      if (request !== latestRequest.current) return;
      setLoading(false);
      if (!result?.success) {
        setResults([]);
        setSearchError((result && !result.success && result.error) || 'Search failed. Try again.');
        return;
      }
      setResults(result.data);
      setActive(0);
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [open, query, search]);

  // Close the results when focus or a click leaves the picker.
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent | FocusEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    // Escape closes the results, not the sheet or dialog around the picker.
    // Radix listens on `document` while capturing, so this listens on `window`,
    // which captures first.
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('focusin', close);
    window.addEventListener('keydown', escape, true);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('focusin', close);
      window.removeEventListener('keydown', escape, true);
    };
  }, [open]);

  const toggle = (item: T) => {
    if (lockedReason?.(item)) return;
    onChange(
      chosen.has(item.value)
        ? value.filter((existing) => existing.value !== item.value)
        : [...value, item],
    );
  };

  const remove = (item: T) => onChange(value.filter((existing) => existing.value !== item.value));

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      if (results.length === 0) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((current) => (current + step + results.length) % results.length);
    } else if (event.key === 'Enter') {
      // Never submit the surrounding form from the search box.
      event.preventDefault();
      const item = results[active];
      if (open && item) toggle(item);
    }
  };

  const visible = expanded ? value : value.slice(0, COLLAPSED_COUNT);
  const showResults = open && !disabled;

  return (
    <div ref={rootRef} className="flex flex-col gap-3" data-testid={testId}>
      <div className="flex flex-col gap-1">
        <label htmlFor={inputId} className="flex items-center gap-2 text-sm font-medium">
          {label}
          <span className="text-muted-foreground text-xs font-normal tabular-nums">
            {value.length} selected
          </span>
        </label>
        {description && <p className="text-muted-foreground text-xs">{description}</p>}
        {error && (
          <p role="alert" className="text-destructive text-xs">
            {error}
          </p>
        )}
      </div>

      {!disabled && (
        <div className="relative">
          <Search
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden="true"
          />
          <Input
            id={inputId}
            role="combobox"
            aria-expanded={showResults}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={
              showResults && results[active] ? `${id}-option-${results[active].value}` : undefined
            }
            autoComplete="off"
            spellCheck={false}
            value={query}
            placeholder={placeholder}
            maxLength={100}
            className="pr-9 pl-9"
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            // Not on focus: a sheet focuses its first field on opening, and the
            // results shouldn't pop up over the form unasked. Arrow keys open them too.
            onClick={() => setOpen(true)}
            onKeyDown={onKeyDown}
            data-testid={testId && `${testId}-search`}
          />
          {showResults && loading && (
            <LoaderCircle
              className="text-muted-foreground absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin"
              aria-label="Searching"
            />
          )}

          {showResults && (
            <div className="bg-popover absolute inset-x-0 top-full z-10 mt-1 overflow-hidden rounded-lg border border-border shadow-lg">
              <div
                id={listId}
                role="listbox"
                aria-label={`${label} results`}
                className="max-h-72 overflow-y-auto py-1"
              >
                {results.map((item, index) => {
                  const reason = lockedReason?.(item);
                  const selected = chosen.has(item.value) || !!reason;
                  return (
                    <ListItem
                      key={item.value}
                      id={`${id}-option-${item.value}`}
                      role="option"
                      aria-selected={selected}
                      aria-disabled={!!reason}
                      // Keeps focus in the search box while clicking.
                      onPointerDown={(event) => event.preventDefault()}
                      onClick={() => toggle(item)}
                      onPointerMove={() => setActive(index)}
                      className={cn(
                        'py-2',
                        reason ? 'cursor-not-allowed' : 'cursor-pointer',
                        index === active && !reason && 'bg-accent',
                      )}
                      muted={!!reason}
                      media={
                        selected ? (
                          <Check className="text-primary size-4" />
                        ) : (
                          <Plus className="text-muted-foreground size-4" />
                        )
                      }
                      title={item.label}
                      badge={reason ?? item.note}
                      description={item.description}
                      monospace={monospace}
                      testId={testId && `${testId}-result-${item.value}`}
                    />
                  );
                })}
              </div>
              {!loading && (results.length === 0 || searchError) && (
                <p
                  className={cn(
                    'px-3 py-3 text-sm',
                    searchError ? 'text-destructive' : 'text-muted-foreground',
                  )}
                  role={searchError ? 'alert' : undefined}
                >
                  {searchError ?? (query ? `Nothing matches “${query}”.` : 'Nothing to add.')}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {value.length === 0 ? (
        <PickerEmpty {...empty} testId={testId && `${testId}-empty`} />
      ) : (
        <div className="flex flex-col gap-1.5">
          <ItemGroup
            aria-label={`Selected ${label.toLowerCase()}`}
            className="overflow-hidden rounded-lg border border-border"
          >
            {visible.map((item, index) => {
              const reason = lockedReason?.(item);
              return (
                <Fragment key={item.value}>
                  {index > 0 && <ItemSeparator />}
                  <ListItem
                    role="listitem"
                    title={item.label}
                    badge={reason ?? item.note}
                    description={item.description}
                    monospace={monospace}
                    actions={
                      !disabled && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          className="text-muted-foreground -mr-1"
                          onClick={() => remove(item)}
                          aria-label={`Remove ${item.label}`}
                        >
                          <X aria-hidden="true" />
                        </Button>
                      )
                    }
                    testId={testId && `${testId}-selected-${item.value}`}
                  />
                </Fragment>
              );
            })}
          </ItemGroup>
          {value.length > COLLAPSED_COUNT && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              className="text-muted-foreground self-start"
              onClick={() => setExpanded((current) => !current)}
              aria-expanded={expanded}
            >
              {expanded ? 'Show fewer' : `Show all ${value.length}`}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

function PickerEmpty({
  title,
  description,
  icon: Icon = Inbox,
  testId,
}: PickerEmptyState & { testId?: string }) {
  return (
    <Empty className="gap-3 border border-border p-5 md:p-6" data-testid={testId}>
      <EmptyHeader className="gap-1">
        <EmptyMedia variant="icon" className="mb-1 size-9 [&_svg:not([class*='size-'])]:size-5">
          <Icon aria-hidden />
        </EmptyMedia>
        <EmptyTitle className="text-sm">{title}</EmptyTitle>
        {description && <EmptyDescription className="text-xs">{description}</EmptyDescription>}
      </EmptyHeader>
    </Empty>
  );
}

export default SearchPicker;
