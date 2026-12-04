/**
 * Scope helpers for the composition root.
 *
 * Usage:
 *   const service = singleton(() => new MyService(dep));   // one instance, shared
 *   const writer  = transient(() => new CsvWriter());       // factory, new per call
 *
 * The consuming class receives `Transient<T>` and calls it to get a fresh instance:
 *   class MyService {
 *     constructor(private csvWriter: Transient<CsvWriter>) {}
 *     export() { const w = this.csvWriter(); }
 *   }
 */

export type Transient<T> = () => T;

/** Builds one shared instance. A no-op at runtime; makes singleton intent explicit. */
export function singleton<T>(factory: () => T): T {
  return factory();
}

/** Returns the factory as-is so the caller creates a fresh instance on each call. */
export function transient<T>(factory: () => T): Transient<T> {
  return factory;
}
