import 'server-only';

import type { Db } from '@lib/db';
import { singleton } from '@lib/core/scope';
import { RoleRepository } from './role.repository';
import { RoleService } from './role.service';

export function createRoleModule({ db }: { db: Db }) {
  const repo = singleton(() => new RoleRepository(db));
  return { service: singleton(() => new RoleService(repo)) };
}
