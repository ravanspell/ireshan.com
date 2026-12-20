import 'server-only';

import type { Db } from '@lib/db';
import { singleton } from '@lib/core/scope';
import type { PermissionService } from '@modules/permission/permission.service';
import type { RoleService } from '@modules/role/role.service';
import { UserController } from './user.controller';
import { UserRepository } from './user.repository';
import { UserService } from './user.service';

/** Wires the user module. Called once, by `@lib/composition`. */
export function createUserModule({
  db,
  roleService,
  permissionService,
}: {
  db: Db;
  roleService: RoleService;
  permissionService: PermissionService;
}) {
  const repo = singleton(() => new UserRepository(db));
  const service = singleton(() => new UserService(repo, roleService, permissionService));
  return { service, controller: singleton(() => new UserController(service)) };
}
