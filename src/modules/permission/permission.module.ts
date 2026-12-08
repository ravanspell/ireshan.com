import 'server-only';

import type { Db } from '@lib/db';
import { singleton } from '@lib/core/scope';
import { PermissionRepository } from './permission.repository';
import { PermissionService } from './permission.service';

export function createPermissionModule({ db }: { db: Db }) {
  const repo = singleton(() => new PermissionRepository(db));
  return { service: singleton(() => new PermissionService(repo)) };
}
