import 'dotenv/config';
import { defineConfig } from 'prisma/config';

/**
 * Prisma CLI config.
 *
 * Used by CLI commands only (migrate, generate, studio); the app connects through the driver
 * adapter in `src/lib/db.ts`. Prisma 7 doesn't load `.env` itself, hence `dotenv/config`.
 */

/**
 * Connection for CLI commands: `DIRECT_URL`, since the transaction pooler can't run
 * migrations, falling back to `DATABASE_URL`.
 */
const migrationUrl = process.env.DIRECT_URL ?? process.env.DATABASE_URL;

export default defineConfig({
  // A folder: Prisma reads every `.prisma` file in it.
  schema: 'prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  // Omitted when unset, so commands that need no database (e.g. `prisma generate`) still run.
  ...(migrationUrl ? { datasource: { url: migrationUrl } } : {}),
});
