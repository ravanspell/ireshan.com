import 'server-only';

import type { Db } from '@lib/db';
import { singleton } from '@lib/core/scope';
import { RateLimitRepository } from './rate-limit.repository';
import { RateLimitService } from './rate-limit.service';

/** Wires the rate-limit module. Called once, by `@lib/composition`. */
export function createRateLimitModule({ db }: { db: Db }) {
  const repo = singleton(() => new RateLimitRepository(db));
  return { service: singleton(() => new RateLimitService(repo)) };
}
