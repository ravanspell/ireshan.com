import 'server-only';

import type { Db } from '@lib/db';
import { RateLimitRepository } from './rate-limit.repository';
import { RateLimitService } from './rate-limit.service';

/** Wires the rate-limit module. Called once, by `@lib/composition`. */
export function createRateLimitModule({ db }: { db: Db }) {
  return { service: new RateLimitService(new RateLimitRepository(db)) };
}
