import type { Prisma } from '@generated/prisma/client';
import type { Db } from '@lib/db';
import { getTransactionClient } from '@lib/transaction';

/**
 * Base Repository class
 * All repository classes should extend this base class
 */
export abstract class BaseRepository {
  /**
   * Private so subclasses can't query it directly: a query on `db` inside a
   * `@Transactional` method would run outside the transaction.
   */
  constructor(private readonly db: Db) {}

  /**
   * Returns the active Prisma transaction client when inside a `@Transactional`
   * method, or the global `db` instance otherwise. The only way repositories
   * reach Prisma.
   */
  protected get tx(): Db | Prisma.TransactionClient {
    return getTransactionClient() ?? this.db;
  }

  /**
   * Escapes `%`, `_` and `\` so a search matches them as typed, not as LIKE
   * wildcards. Prisma's `contains` and `startsWith` don't escape them. Both
   * Prisma and raw `ESCAPE '\'` patterns use `\`, Postgres's default escape.
   *
   * @example
   * ```ts
   * where: { name: { contains: this.escapeLike(search), mode: 'insensitive' } }
   * ```
   */
  protected escapeLike(text: string): string {
    return text.replace(/[\\%_]/g, (char) => `\\${char}`);
  }

  /**
   * Narrow a validated object to what Prisma accepts for a `Json` column.
   *
   * Prisma's `InputJsonValue` demands an index signature, which a precise
   * validated type doesn't have - even though the value is plain JSON. The cast
   * belongs at the Prisma boundary, so it lives here and nowhere else.
   */
  protected asJson<T extends object>(value: T): Prisma.InputJsonObject {
    return value as unknown as Prisma.InputJsonObject;
  }
}
