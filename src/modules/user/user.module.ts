import 'server-only';

import type { Db } from '@lib/db';
import { UserRepository } from './user.repository';
import { UserService } from './user.service';

/** Wires the user module. Called once, by `@lib/composition`. */
export function createUserModule({ db }: { db: Db }) {
  return { service: new UserService(new UserRepository(db)) };
}
