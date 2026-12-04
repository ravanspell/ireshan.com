import 'server-only';

import type { RateLimitService } from '@modules/rate-limit/rate-limit.service';
import { singleton } from '@lib/core/scope';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

/** Wires the auth module. Called once, by `@lib/composition`. */
export function createAuthModule({ rateLimitService }: { rateLimitService: RateLimitService }) {
  const service = singleton(() => new AuthService(rateLimitService));
  return { service, controller: singleton(() => new AuthController(service)) };
}
