import 'server-only';

import type { Db } from '@lib/db';
import { singleton } from '@lib/core/scope';
import { PermissionController } from './permission.controller';
import { PermissionRepository } from './permission.repository';
import { PermissionService } from './permission.service';

/** Wires the permission module. Called once, by `@lib/composition`. */
export function createPermissionModule({ db }: { db: Db }) {
  const repo = singleton(() => new PermissionRepository(db));
  const service = singleton(() => new PermissionService(repo));
  return { service, controller: singleton(() => new PermissionController(service)) };
}
