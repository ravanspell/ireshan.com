import type { POST_ERRORS } from './post';
import type { SYSTEM_ERRORS } from './system';

/**
 * Error codes: plain identifiers, listed per module. A throw passes one as its
 * `errorCode` to say which failure it is; nothing reads meaning out of a code.
 *
 * Naming convention, for people reading code and logs: `<MODULE>-<KIND>-<NNNN>`,
 * e.g. `PST-C-0001`.
 * - MODULE: three uppercase letters, one per module (`PST` post, `SYS` system…).
 * - KIND: one letter for the kind of failure: `V` validation, `B` business rule,
 *   `A` not signed in, `P` no permission, `N` not found, `C` conflict, `R` rate
 *   limited, `E` external service down, `S` system.
 * - NNNN: four digits, in order.
 *
 * Kept in review, not by the compiler: the convention, that the code fits the
 * error class it's thrown with, and that a code once shipped is never reused,
 * renumbered or given another meaning, because the frontend and the logs
 * depend on it.
 *
 * Adding a module's codes: create `codes/<module>.ts` with its list, export it
 * below, and add it to `ErrorCode`.
 */

export * from './post';
export * from './system';

type ValueOf<T> = T[keyof T];

/**
 * Every listed code, e.g. `'PST-C-0001'`. `errorCode` and the frontend's
 * handlers are typed with it, so a code that isn't listed doesn't compile.
 */
export type ErrorCode = ValueOf<typeof SYSTEM_ERRORS>['code'] | ValueOf<typeof POST_ERRORS>;
