import 'server-only';

import type { Db } from '@lib/db';
import { singleton } from '@lib/core/scope';
import { UserRepository } from './user.repository';
import { UserService } from './user.service';

/** Wires the user module. Called once, by `@lib/composition`. */
export function createUserModule({ db }: { db: Db }) {
  const repo = singleton(() => new UserRepository(db));
  return { service: singleton(() => new UserService(repo)) };
}
