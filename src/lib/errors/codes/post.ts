/**
 * Post module (`src/modules/post`). Given as `errorCode`, with the failure's
 * message, to a BaseService helper or an error class:
 *
 * ```ts
 * this.conflict('A post with this slug already exists', { errorCode: POST_ERRORS.SLUG_TAKEN });
 * ```
 *
 * Append new codes; never reuse or renumber one.
 */
export const POST_ERRORS = {
  /** Post input that fails its schema; field details travel in `errors`. */
  INVALID_INPUT: 'PST-V-0001',
  /** No post with that id or slug. */
  NOT_FOUND: 'PST-N-0001',
  /** Another post already has the slug. */
  SLUG_TAKEN: 'PST-C-0001',
  /** The drafts list was stale: the post went live after it loaded. */
  PUBLISHED_SINCE_LOADED: 'PST-C-0002',
} as const;
