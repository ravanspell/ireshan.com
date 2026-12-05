import { Db } from '@lib/db';
import { BaseRepository } from '@lib/core/base.repository';
import { toUser, type UserRow } from './user.model';

/**
 * User Repository
 * Reads Supabase Auth's `auth.users` table, which is where users live - there
 * is no user table in our own schema.
 *
 * Raw SQL rather than a Prisma model on purpose: declaring the `auth` schema in
 * `schema.prisma` would put Supabase-owned tables under Migrate, and every
 * `migrate diff` against the live database would propose dropping the ones we
 * don't model. Read-only - Supabase Auth remains the only writer.
 */
export class UserRepository extends BaseRepository {
  constructor(db: Db) {
    super(db);
  }

  /**
   * A user's public profile, or null for an id with no auth user (e.g. a
   * deleted account). Selects only the metadata keys a reader may see.
   */
  public async findById(id: string) {
    const rows = await this.tx.$queryRaw<UserRow[]>`
      SELECT
        id::text                                AS id,
        raw_user_meta_data ->> 'full_name'      AS name,
        raw_user_meta_data ->> 'avatar_url'     AS avatar_url
      FROM auth.users
      WHERE id = ${id}::uuid
    `;

    return rows[0] ? toUser(rows[0]) : null;
  }
}
