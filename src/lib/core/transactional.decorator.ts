import { IsolationLevel, runInTransaction } from '@lib/transaction';

export { IsolationLevel };

interface TransactionalOptions {
  isolationLevel?: IsolationLevel;
}

/**
 * Wraps a service method in a Prisma transaction.
 *
 * Repositories reached during the call automatically use the transaction
 * client via `BaseRepository.tx`, so no changes are needed at the call site.
 *
 * @example
 * class PostService extends BaseService {
 *   @Transactional()
 *   async createPost(data: CreatePostDto) { ... }
 *
 *   @Transactional({ isolationLevel: IsolationLevel.Serializable })
 *   async transferCredits(from: string, to: string, amount: number) { ... }
 * }
 */
export function Transactional(options?: TransactionalOptions): MethodDecorator {
  return function (_target, _key, descriptor: PropertyDescriptor) {
    const original: (...args: unknown[]) => Promise<unknown> = descriptor.value;
    descriptor.value = async function (this: unknown, ...args: unknown[]) {
      return runInTransaction(() => original.apply(this, args), options?.isolationLevel);
    };
    return descriptor;
  };
}
