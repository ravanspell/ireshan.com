import 'server-only';

/**
 * Composition root.
 *
 * - Each module wires its own classes in `<name>.module.ts`; this file only
 *   connects modules to each other.
 * - Modules are created in dependency order. A module can only use one created
 *   above it, so a dependency cycle is a compile error.
 * - Installs the session check `@Authenticated()` uses, and the access
 *   resolver `@Authenticated({ roles, permissions })` uses: it merges the role
 *   module's grants with the permission module's direct grants.
 * - Exports only controllers, for use in `app/`.
 *
 * Lifetimes — use the helpers from `@lib/core/scope` to make intent explicit:
 *
 * - Singleton (default): `singleton(() => new MyService(dep))`
 *   Built once per server process, shared by all requests.
 *   Classes must not keep per-request state on `this`.
 *
 * - Transient: `transient(() => new CsvWriter())`
 *   Returns a factory (`() => T`). The consuming class receives it and calls
 *   it whenever a fresh instance is needed. Each call site gets its own object.
 *
 * - Per-request: don't create objects per request. Thread request data through
 *   `AsyncLocalStorage` (see `currentUser()` in `@lib/auth/auth-utils`) or
 *   Next's `cookies()`.
 */

import { installSessionCheck } from '@lib/auth/auth-utils';
import { installAccessResolver } from '@lib/auth/permission-utils';
import { toUserAccess } from '@lib/auth/access-policy';
import { db } from '@lib/db';
import { Llm } from '@lib/ai/llm';

import { createAiWritingModule } from '@modules/ai-writing/ai-writing.module';
import { createAuthModule } from '@modules/auth/auth.module';
import { createMediaModule } from '@modules/media/media.module';
import { createPermissionModule } from '@modules/permission/permission.module';
import { createPostModule } from '@modules/post/post.module';
import { createRateLimitModule } from '@modules/rate-limit/rate-limit.module';
import { createRoleModule } from '@modules/role/role.module';
import { createTagModule } from '@modules/tag/tag.module';
import { createUserModule } from '@modules/user/user.module';

// ---------- Infrastructure (`db` is the process-wide pool) ----------

const llm = new Llm();

// ---------- Modules, in dependency order ----------

const rateLimit = createRateLimitModule({ db });
const permission = createPermissionModule({ db });
const role = createRoleModule({ db, permissionService: permission.service });
const user = createUserModule({
  db,
  roleService: role.service,
  permissionService: permission.service,
});
const tag = createTagModule({ db });
const auth = createAuthModule({ rateLimitService: rateLimit.service });
const post = createPostModule({ db, tagService: tag.service, userService: user.service });
const media = createMediaModule();
const aiWriting = createAiWritingModule({ llm });

// `@Authenticated()` fails closed until this runs. It runs as soon as this
// module is evaluated, and services are only reachable through the controllers
// exported below, so no decorated method can be called before it.
installSessionCheck(() => auth.service.getCurrentUser());

// Role and permission checks fail closed until this runs, too. A user's access is their
// roles' permissions plus their direct grants; the two modules don't depend on
// each other, so the merge happens here.
installAccessResolver(async (userId) => {
  const [roleGrants, directPermissions] = await Promise.all([
    role.service.getUserRoles(userId),
    permission.service.getUserPermissions(userId),
  ]);
  return toUserAccess(roleGrants, directPermissions);
});

// ---------- Controllers: the entry points `app/` imports ----------

export const aiWritingController = aiWriting.controller;
export const authController = auth.controller;
export const mediaController = media.controller;
export const permissionController = permission.controller;
export const postController = post.controller;
export const roleController = role.controller;
export const userController = user.controller;
export const tagController = tag.controller;
