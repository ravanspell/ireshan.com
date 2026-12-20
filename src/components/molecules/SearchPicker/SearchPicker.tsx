'use client';

import { useEffect, useEffectEvent, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, LoaderCircle, Plus, Search } from 'lucide-react';
import { Input } from '@/components/atoms/input';
import ListItem from '@molecules/ListItem/ListItem';
import { useDebouncedValue } from '@hooks/useDebouncedValue';
import type { SearchAction } from '@/lib/search';
import { cn } from '@/lib/utils';

export interface PickerOption {
  /** Unique key, e.g. a role id or a permission key. */
  value: string;
  label: string;
  description?: string | null;
  /** An identifier under the label, in monospace, e.g. a permission's key. */
  code?: string;
  /** Short tag after the label, e.g. "Built-in" or "6 permissions". */
  note?: string;
}

export interface SearchPickerProps<T extends PickerOption> {
  /** Prefix for element ids. Unique on the page. */
  id: string;
  label: string;
  description?: string;
  /** The chosen items. Controlled: the caller owns them. */
  value: T[];
  onChange: (value: T[]) => void;
  /** Finds items to add. Called as the user types, never with an empty query. */
  search: SearchAction<T>;
  /**
   * Why an item can't be picked, e.g. "From editor" for a permission a chosen
   * role already gives. Such results show the reason and stay locked.
   */
  lockedReason?: (item: T) => string | undefined;
  placeholder?: string;
  /** Hides the search, e.g. for a read-only role or while saving. */
  disabled?: boolean;
  /** Message under the label when the form rejected the selection. */
  error?: string;
  testId?: string;
}

/** Wait after the last keystroke before searching. */
const DEBOUNCE_MS = 200;

/**
 * Pick items from a list too long to show whole, by searching on the server a
 * page of results at a time. Nothing is fetched until the user types; chosen
 * items in the results show ticked. Show the chosen items beside it with `SelectionList`.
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
  // Only the newest search may update the results; slower, older ones are dropped.
  const latestRequest = useRef(0);
  const rootRef = useRef<HTMLDivElement>(null);

  const chosen = new Set(value.map((item) => item.value));

  const runSearch = useEffectEvent(async (text: string, request: number) => {
    setLoading(true);
    setSearchError(null);
    const result = await search(text).catch(() => null);
    if (request !== latestRequest.current) return;
    setLoading(false);
    if (!result?.success) {
      setResults([]);
      setSearchError((result && !result.success && result.error) || 'Search failed. Try again.');
      return;
    }
    setResults(result.data);
    setActive(0);
  });

  const text = query.trim();
  // The search follows the text once typing pauses, not on every keystroke.
  const debouncedText = useDebouncedValue(text, DEBOUNCE_MS);
  // Only a query searches; an empty box lists nothing and asks the server nothing.
  // The chosen items are listed outside the picker, by `SelectionList`.
  const searching = text !== '';
  const listed = searching ? results : [];

  useEffect(() => {
    // A newer request number also drops any search still in flight.
    const request = ++latestRequest.current;
    if (!open || !debouncedText) return;
    void runSearch(debouncedText, request);
  }, [open, debouncedText]);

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

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      if (listed.length === 0) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((current) => (current + step + listed.length) % listed.length);
    } else if (event.key === 'Enter') {
      // Never submit the surrounding form from the search box.
      event.preventDefault();
      const item = listed[active];
      if (open && item) toggle(item);
    }
  };

  const showResults = open && !disabled;

  return (
    <div ref={rootRef} className="flex flex-col gap-2" data-testid={testId}>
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
              showResults && listed[active] ? `${id}-option-${listed[active].value}` : undefined
            }
            autoComplete="off"
            spellCheck={false}
            value={query}
            placeholder={placeholder}
            maxLength={100}
            className="pr-9 pl-9"
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
              setOpen(true);
            }}
            // Not on focus: a sheet focuses its first field on opening, and the
            // results shouldn't pop up over the form unasked. Arrow keys open them too.
            onClick={() => setOpen(true)}
            onKeyDown={onKeyDown}
            data-testid={testId && `${testId}-search`}
          />
          {showResults && searching && loading && (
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
                {listed.map((item, index) => {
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
                      code={item.code}
                      badge={reason ?? item.note}
                      description={item.description}
                      testId={testId && `${testId}-result-${item.value}`}
                    />
                  );
                })}
              </div>
              {!(searching && loading) && (listed.length === 0 || (searching && searchError)) && (
                <p
                  className={cn(
                    'px-3 py-3 text-sm',
                    searching && searchError ? 'text-destructive' : 'text-muted-foreground',
                  )}
                  role={searching && searchError ? 'alert' : undefined}
                >
                  {!searching
                    ? `Type to search ${label.toLowerCase()}.`
                    : (searchError ?? `Nothing matches “${text}”.`)}
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default SearchPicker;
