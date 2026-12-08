/**
 * Every permission an endpoint can require: the source of truth for permission
 * keys. Require them with `@Authenticated({ permissions: [...] })`.
 *
 * Which role holds which permission lives in the database, not here.
 * `npm run db:seed` syncs these keys into the `permissions` table, so run it
 * after adding one.
 */
export const PERMISSIONS = {
  /** Read any post, drafts included. Published posts are public. */
  POST_READ: 'post:read',
  /** Create posts and edit their content. */
  POST_WRITE: 'post:write',
  /** Change whether a post is live: publish or unpublish. */
  POST_PUBLISH: 'post:publish',
  /** Permanently delete posts. */
  POST_DELETE: 'post:delete',
  /** List tags. */
  TAG_READ: 'tag:read',
  /** Create and rename tags. */
  TAG_WRITE: 'tag:write',
  /** Delete tags. */
  TAG_DELETE: 'tag:delete',
  /** Upload images for posts. */
  MEDIA_UPLOAD: 'media:upload',
  /** Use the AI writing assistant. */
  AI_GENERATE: 'ai:generate',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
