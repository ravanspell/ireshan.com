/**
 * Every permission an endpoint can require: the source of truth for permission
 * keys. Require them with `@Authenticated({ permissions: [...] })`.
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
  /** See users, their email addresses, and the roles and permissions they hold. */
  USER_READ: 'user:read',
  /** See roles and the permissions they grant. */
  ROLE_READ: 'role:read',
  /** Create custom roles and choose their permissions, granting only permissions they hold themselves. */
  ROLE_WRITE: 'role:write',
  /** Delete custom roles. Users who held one lose what it gave them. */
  ROLE_DELETE: 'role:delete',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
