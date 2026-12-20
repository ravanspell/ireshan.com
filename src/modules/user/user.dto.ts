import { z } from 'zod';

/** Users shown per page on Settings › Users. */
export const USERS_PAGE_SIZE = 25;

/**
 * The Users tab's search and page, from the URL (`?q=ada&page=2`). Anything
 * malformed falls back to the first page of all users instead of failing.
 */
export const listUsersSchema = z.object({
  /** Matched against email and display name. */
  q: z.string().trim().max(100).catch(''),
  page: z.coerce.number().int().min(1).catch(1),
});

export type ListUsersQuery = z.infer<typeof listUsersSchema>;

/**
 * The full set of roles and direct permissions a user should end up with.
 * Replaces what they hold, so the form sends every checked box, not a diff.
 */
export const updateUserAccessSchema = z.object({
  userId: z.uuid('Unknown user'),
  roleIds: z.array(z.string().min(1)).max(50),
  permissionKeys: z.array(z.string().min(1)).max(200),
});

export type UpdateUserAccessData = z.infer<typeof updateUserAccessSchema>;
