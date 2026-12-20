import { z } from 'zod';

/** Role names follow the built-in ones (`admin`, `editor`): lowercase, URL- and SQL-friendly. */
const roleName = z
  .string()
  .trim()
  .min(2, 'Use at least 2 characters')
  .max(32, 'Use at most 32 characters')
  .regex(/^[a-z][a-z0-9-]*$/, 'Use lowercase letters, numbers and hyphens, starting with a letter');

/** A new custom role. Shared by the Roles tab's form and the server. */
export const createRoleSchema = z.object({
  name: roleName,
  description: z.string().trim().max(200, 'Use at most 200 characters'),
  /** Every permission the role grants. */
  permissionKeys: z.array(z.string().min(1)).max(200),
});

export type CreateRoleData = z.infer<typeof createRoleSchema>;

/** An edit to an existing role. Replaces its name, description and permissions. */
export const updateRoleSchema = createRoleSchema.extend({
  id: z.string().min(1),
});

export type UpdateRoleData = z.infer<typeof updateRoleSchema>;

/** A role's id, e.g. to delete it. */
export const roleIdSchema = z.uuid('Unknown role');
