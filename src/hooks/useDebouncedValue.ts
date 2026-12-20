'use client';

import { useEffect, useState } from 'react';

/**
 * Returns `value` once it has stopped changing for `delayMs`. For work that should
 * follow typing without running on every keystroke, such as a server search.
 *
 * Generic over the value's type, so it debounces anything: a string, a number,
 * or an object of filters. Objects are compared by reference, so pass a stable
 * (memoized) object, or each render counts as a change and restarts the wait.
 *
 * @typeParam T - Type of the value, inferred from `value`; the result has the same type
 * @param value - The value that changes, e.g. a search box's text
 * @param delayMs - How long `value` must stay the same before it is returned
 * @returns The last value that stayed unchanged for `delayMs`. Starts as the first `value`.
 *
 * @example
 * // A string: search once typing pauses.
 * const debouncedQuery = useDebouncedValue(query, 200);
 * useEffect(() => {
 *   if (debouncedQuery) void search(debouncedQuery);
 * }, [debouncedQuery]);
 *
 * @example
 * // Any other type works the same way: here a number.
 * const debouncedPrice = useDebouncedValue<number>(price, 300);
 */
export function useDebouncedValue<T>(value: T, delayMs: number): T {
  // Starts at the first value, so the first render has something to show.
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    // Take the value once it has stayed the same for `delayMs`...
    const timer = setTimeout(() => setDebounced(value), delayMs);
    // ...and restart the wait whenever it changes again before then.
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
