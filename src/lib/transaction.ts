import { AsyncLocalStorage } from 'async_hooks';
import { Prisma } from '@generated/prisma/client';
import { db } from '@lib/db';

export { Prisma as PrismaNamespace };

type TransactionClient = Prisma.TransactionClient;

export type IsolationLevel = Prisma.TransactionIsolationLevel;
/** Convenience re-export so callers don't need a separate Prisma import. */
export const IsolationLevel = Prisma.TransactionIsolationLevel;

const transactionStorage = new AsyncLocalStorage<TransactionClient>();

/** Returns the active Prisma transaction client, or undefined outside a transaction. */
export function getTransactionClient(): TransactionClient | undefined {
  return transactionStorage.getStore();
}

/**
 * Runs `fn` inside a Prisma transaction.
 *
 * Any repository that calls `this.tx` will automatically use the transaction
 * client for the duration of the call, without needing it passed explicitly.
 */
export async function runInTransaction<T>(
  fn: () => Promise<T>,
  isolationLevel?: IsolationLevel,
): Promise<T> {
  return db.$transaction((tx) => transactionStorage.run(tx, fn), {
    isolationLevel,
  });
}
