import { Prisma } from '@generated/prisma/client';
import { BaseRepository } from '@lib/core/base.repository';
import {
  toUser,
  toUserAccountProfile,
  type UserAccountProfile,
  type UserAccountRow,
  type UserRow,
} from './user.model';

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

  /**
   * A page of accounts, newest first, whose email or display name contains
   */
  public async findAccounts(
    search: string,
    offset: number,
    limit: number,
  ): Promise<UserAccountProfile[]> {
    const rows = await this.tx.$queryRaw<UserAccountRow[]>`
      SELECT
        id::text                                                  AS id,
        email,
        coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name') AS name,
        raw_user_meta_data ->> 'avatar_url'                       AS avatar_url,
        created_at,
        last_sign_in_at
      FROM auth.users
      WHERE ${this.accountFilter(search)}
      ORDER BY created_at DESC, id
      OFFSET ${offset}
      LIMIT ${limit}
    `;

    return rows.map(toUserAccountProfile);
  }

  /** How many accounts `findAccounts` matches across all pages. */
  public async countAccounts(search: string): Promise<number> {
    const rows = await this.tx.$queryRaw<{ count: bigint }[]>`
      SELECT count(*) AS count FROM auth.users WHERE ${this.accountFilter(search)}
    `;

    return Number(rows[0]?.count ?? 0);
  }

  /**
   * Real, current accounts - not deleted or anonymous ones - whose email or name
   * contains `search`. `%` and `_` in the search match themselves, not any text.
   */
  private accountFilter(search: string): Prisma.Sql {
    const current = Prisma.sql`deleted_at IS NULL AND is_anonymous IS NOT TRUE`;
    if (!search) return current;

    const pattern = `%${this.escapeLike(search)}%`;
    return Prisma.sql`${current} AND (
      email ILIKE ${pattern} ESCAPE '\\'
      OR coalesce(raw_user_meta_data ->> 'full_name', raw_user_meta_data ->> 'name') ILIKE ${pattern} ESCAPE '\\'
    )`;
  }
}
