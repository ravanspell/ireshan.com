/**
 * One page of a longer list. `page` counts from 1. Returned by services and
 * rendered by the `Pagination` molecule.
 */
export interface Page<T> {
  items: T[];
  /** Matching items across all pages. */
  total: number;
  page: number;
  pageSize: number;
}
