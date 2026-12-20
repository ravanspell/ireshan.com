import { z } from 'zod';
import type { ControllerResult } from '@lib/core/base.controller';

/**
 * Most results a picker search returns. Pickers search on the server instead
 * of loading whole catalogs, so lists such as roles and permissions can grow
 * without the page growing with them.
 */
export const SEARCH_RESULT_LIMIT = 20;

/** A search box's text. Anything malformed searches for everything (the first results). */
export const searchQuerySchema = z.string().trim().max(100).catch('');

/** A Server Action behind a picker: up to `SEARCH_RESULT_LIMIT` matches for `query`, best first. */
export type SearchAction<T> = (query: string) => Promise<ControllerResult<T[]>>;
