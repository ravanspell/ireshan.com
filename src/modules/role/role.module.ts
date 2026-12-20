import 'server-only';

import type { Db } from '@lib/db';
import { singleton } from '@lib/core/scope';
import type { PermissionService } from '@modules/permission/permission.service';
import { RoleController } from './role.controller';
import { RoleRepository } from './role.repository';
import { RoleService } from './role.service';

/** Wires the role module. Called once, by `@lib/composition`. */
export function createRoleModule({
  db,
  permissionService,
}: {
  db: Db;
  permissionService: PermissionService;
}) {
  const repo = singleton(() => new RoleRepository(db));
  const service = singleton(() => new RoleService(repo, permissionService));
  return { service, controller: singleton(() => new RoleController(service)) };
}
