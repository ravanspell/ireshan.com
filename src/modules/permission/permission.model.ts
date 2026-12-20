/** A permission from the catalog (`prisma/reference/10_permissions.sql`), as the settings pages list it. */
export interface PermissionInfo {
  /** e.g. `post:delete`. See `PERMISSIONS` in `src/lib/constants/permissions.ts`. */
  key: string;
  description: string | null;
}
