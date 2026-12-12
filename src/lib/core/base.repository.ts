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
